using System.Security.Claims;
using Balagh.Data;
using Balagh.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Balagh.Controllers;

// Handle new incident reports and public reference lookups.
[ApiController, Route("api/reports")]
public class ReportsController(ReportDatabase database) : ControllerBase
{
    // File sizes are measured in bytes. This is 50 MiB.
    private const long MaxVideo = 50 * 1024 * 1024;
    private static readonly Dictionary<string, string> VideoTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".mp4"] = "video/mp4", [".mov"] = "video/quicktime", [".webm"] = "video/webm"
    };
    // Read the multipart form, validate its values and save the report.
    [HttpPost, RequestFormLimits(MultipartBodyLengthLimit = 52 * 1024 * 1024)]
    public async Task<IActionResult> Submit([FromForm] ReportInput input)
    {
        // Check the selected options, incident date and required general location.
        if (!Choices.Categories.Contains(input.Category) || !Choices.Governorates.Contains(input.Governorate))
            return BadRequest(new { message = "Select a valid category and governorate." });
        if (input.IncidentDate is null || input.IncidentDate.Value > DateOnly.FromDateTime(DateTime.Today))
            return BadRequest(new { message = "The incident date cannot be in the future." });
        if (input.Location.Trim().Length < 2)
            return BadRequest(new { message = "Enter a general location." });
        // Coordinates must be supplied together and fall within geographic ranges.
        if (input.Latitude.HasValue != input.Longitude.HasValue ||
            (input.Latitude is double lat && (!double.IsFinite(lat) || lat < -90 || lat > 90)) ||
            (input.Longitude is double lon && (!double.IsFinite(lon) || lon < -180 || lon > 180)) ||
            (input.LocationAccuracy is double accuracy &&
             (!input.Latitude.HasValue || !double.IsFinite(accuracy) || accuracy < 0)))
            return BadRequest(new { message = "The shared coordinates are invalid." });
        if (input.Registered && User.Identity?.IsAuthenticated != true)
            return BadRequest(new { message = "Log in to submit as a registered citizen." });
        // Keep video metadata separate from the generated file name on disk.
        string? file = null, name = null, type = null, path = null;
        if (input.Video is not null)
        {
            // This prototype checks the extension and size of the uploaded file.
            var extension = Path.GetExtension(input.Video.FileName);
            if (input.Video.Length == 0 || input.Video.Length > MaxVideo || !VideoTypes.TryGetValue(extension, out type))
                return BadRequest(new { message = "Choose an MP4, MOV or WebM video up to 50 MB." });
            name = Path.GetFileName(input.Video.FileName);
            file = Guid.NewGuid().ToString("N") + extension.ToLowerInvariant();
            path = Path.Combine(database.VideoDirectory, file);
        }
        // Write the optional video first, then save the report and its metadata.
        try
        {
            if (path is not null)
            {
                await using var stream = System.IO.File.Create(path);
                await input.Video!.CopyToAsync(stream);
            }
            var reference = database.CreateReport(input,
                input.Registered ? User.FindFirstValue(ClaimTypes.NameIdentifier) : null, name, file, type);
            return Ok(new { reference });
        }
        // Remove the newly written file if saving the report fails.
        catch
        {
            if (path is not null && System.IO.File.Exists(path)) System.IO.File.Delete(path);
            throw;
        }
    }
    // Return only the public tracking fields for a matching reference.
    [HttpGet("track/{reference}")]
    public IActionResult Track(string reference)
    {
        var report = database.Report(reference.Trim().ToUpperInvariant());
        if (report is null) return NotFound(new { message = "No report matches that reference." });
        return Ok(new { reference = report["reference"], category = report["category"], status = report["status"],
            events = database.Events(report["id"]!) });
    }
}
