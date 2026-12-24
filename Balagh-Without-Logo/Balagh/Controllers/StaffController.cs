using Balagh.Data;
using Balagh.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Balagh.Controllers;

// Every action in this controller requires the Admin role.
[Authorize(Roles = "Admin")]
public class StaffController(ReportDatabase database, IWebHostEnvironment environment) : Controller
{
    // Serve the staff HTML page from outside the public static-files directory.
    [HttpGet("/staff")]
    public IActionResult Page() => PhysicalFile(Path.Combine(environment.ContentRootPath, "Views", "staff.html"), "text/html; charset=utf-8");

    // Select the report fields displayed by the dashboard.
    [HttpGet("/api/staff/reports")]
    public IActionResult Reports() => Ok(database.Reports().Select(r => new {
        reference = r["reference"], category = r["category"], incidentDate = r["incident_date"],
        governorate = r["governorate"], location = r["location"], description = r["description"],
        status = r["status"], created = r["created"], videoName = r["video_name"],
        latitude = r["latitude"], longitude = r["longitude"], locationAccuracy = r["location_accuracy"]
    }));

    // Stream an attached video and allow range requests for seeking.
    [HttpGet("/api/staff/reports/{reference}/video")]
    public IActionResult Video(string reference)
    {
        var report = database.Report(reference);
        if (report?["video_file"] is not string file) return NotFound();
        var path = Path.Combine(database.VideoDirectory, file);
        if (!System.IO.File.Exists(path)) return NotFound();
        return PhysicalFile(path, report["video_type"] ?? "application/octet-stream", enableRangeProcessing: true);
    }
    // Accept a status from the allowed list and record the change.
    [HttpPost("/api/staff/reports/{reference}/status")]
    public IActionResult Update(string reference, [FromBody] StatusInput input)
    {
        if (!Choices.Statuses.Contains(input.Status)) return BadRequest(new { message = "Select a valid status." });
        if (!database.UpdateStatus(reference, input.Status)) return NotFound();
        return Ok(new { status = input.Status });
    }
}
