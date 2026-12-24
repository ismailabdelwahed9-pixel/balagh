# Stop the test when a PowerShell command fails.
$ErrorActionPreference = 'Stop'
# Use one HTTP client so cookies persist across requests.
Add-Type -AssemblyName System.Net.Http
$handler = [System.Net.Http.HttpClientHandler]::new()
$client = [System.Net.Http.HttpClient]::new($handler)
$client.BaseAddress = [Uri]'http://127.0.0.1:5080'
# Read the antiforgery token and current session.
function Get-Session {
    $response = $client.GetAsync('/api/account/session').Result
    $response.EnsureSuccessStatusCode() | Out-Null
    return ($response.Content.ReadAsStringAsync().Result | ConvertFrom-Json)
}
# Send JSON with the token obtained from the session endpoint.
function Post-Json($url, $body, $token) {
    $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, $url)
    $request.Headers.Add('X-CSRF-TOKEN', $token)
    $request.Content = [System.Net.Http.StringContent]::new(($body | ConvertTo-Json -Compress), [Text.Encoding]::UTF8, 'application/json')
    return $client.SendAsync($request).Result
}
# Confirm that an anonymous request cannot read the staff report list.
$session = Get-Session
$unauthorized = $client.GetAsync('/api/staff/reports').Result
if ([int]$unauthorized.StatusCode -ne 401) { throw "Expected 401, got $($unauthorized.StatusCode)" }
# Build a fictional report with sample coordinates and test video bytes.
$form = [System.Net.Http.MultipartFormDataContent]::new()
foreach ($pair in @{ Category='Vandalism'; IncidentDate='2025-01-15'; Governorate='Cairo'; Location='Demo area'; Description='Fictional test incident'; Registered='false'; Latitude='30.0444'; Longitude='31.2357'; LocationAccuracy='25' }.GetEnumerator()) {
    $form.Add([System.Net.Http.StringContent]::new([string]$pair.Value), $pair.Key)
}
$bytes = [Text.Encoding]::UTF8.GetBytes('video transport test')
$form.Add([System.Net.Http.ByteArrayContent]::new($bytes), 'Video', 'sample.webm')
$request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, '/api/reports')
$request.Headers.Add('X-CSRF-TOKEN', $session.token)
$request.Content = $form
$response = $client.SendAsync($request).Result
if (-not $response.IsSuccessStatusCode) { throw "Submit failed: $($response.Content.ReadAsStringAsync().Result)" }
$reference = ($response.Content.ReadAsStringAsync().Result | ConvertFrom-Json).reference
# Sign in as the development administrator and refresh the token.
$login = Post-Json '/api/account/login' @{email='admin@balagh.test'; password='BalaghDemo2026!'} $session.token
if (-not $login.IsSuccessStatusCode) { throw "Login failed: $($login.Content.ReadAsStringAsync().Result)" }
$session = Get-Session
# Check that the staff response contains the submitted details.
$list = $client.GetAsync('/api/staff/reports').Result
$list.EnsureSuccessStatusCode() | Out-Null
$report = ($list.Content.ReadAsStringAsync().Result | ConvertFrom-Json) | Where-Object reference -eq $reference
if ($report.videoName -ne 'sample.webm' -or $report.location -ne 'Demo area') { throw 'Report details missing' }
if ([double]$report.latitude -ne 30.0444 -or [double]$report.longitude -ne 31.2357 -or [double]$report.locationAccuracy -ne 25) { throw 'Shared location missing' }
# Compare the returned file bytes with the bytes sent earlier.
$video = $client.GetAsync("/api/staff/reports/$reference/video").Result
$video.EnsureSuccessStatusCode() | Out-Null
if ([Text.Encoding]::UTF8.GetString($video.Content.ReadAsByteArrayAsync().Result) -ne 'video transport test') { throw 'Video mismatch' }
# Save a new status and confirm it appears in public tracking.
$update = Post-Json "/api/staff/reports/$reference/status" @{status='Under Review'} $session.token
$update.EnsureSuccessStatusCode() | Out-Null
$track = $client.GetAsync("/api/reports/track/$reference").Result
$track.EnsureSuccessStatusCode() | Out-Null
$tracking = $track.Content.ReadAsStringAsync().Result | ConvertFrom-Json
if ($tracking.status -ne 'Under Review' -or $tracking.events.Count -ne 2) { throw 'Tracking mismatch' }
Write-Output "PASS: anonymous access denied, submission, shared location, admin login, report details, video transfer, status update and tracking. Reference $reference"
# Release the HTTP client when the test is complete.
$client.Dispose()
