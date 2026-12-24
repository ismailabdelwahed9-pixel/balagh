using System.ComponentModel.DataAnnotations;

namespace Balagh.Models;

// An account row as used by the application after reading it from SQLite.
public record Account(long Id, string Name, string Email, string PasswordHash, string Role);

// Data annotations describe the values required when a citizen registers.
public class RegisterInput
{
    [Required, StringLength(80, MinimumLength = 2)]
    public string Name { get; set; } = "";
    [Required, EmailAddress, StringLength(254)]
    public string Email { get; set; } = "";
    [Required, StringLength(128, MinimumLength = 8)]
    public string Password { get; set; } = "";
}

// The login form sends an email and password for account lookup.
public class LoginInput
{
    [Required, EmailAddress] public string Email { get; set; } = "";
    [Required] public string Password { get; set; } = "";
}

// MVC binds the multipart report form to this object, including the optional file.
public class ReportInput
{
    [Required] public string Category { get; set; } = "";
    [Required] public DateOnly? IncidentDate { get; set; }
    [Required] public string Governorate { get; set; } = "";
    [Required, StringLength(120, MinimumLength = 2)] public string Location { get; set; } = "";
    [StringLength(1200)] public string? Description { get; set; }
    // Nullable values distinguish an omitted location from a real zero coordinate.
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public double? LocationAccuracy { get; set; }
    public bool Registered { get; set; }
    public IFormFile? Video { get; set; }
}

// The staff status endpoint receives this JSON body.
public class StatusInput
{
    [Required] public string Status { get; set; } = "";
}

// Shared lists used by the server to validate selectable values.
public static class Choices
{
    public static readonly string[] Categories = ["Theft or stolen property", "Fraud or scam",
        "Online scam / cybercrime", "Harassment", "Vandalism", "Suspicious activity", "Other non-emergency incident"];
    public static readonly string[] Governorates = ["Cairo", "Alexandria", "Giza", "Qalyubia", "Other"];
    public static readonly string[] Statuses = ["Submitted", "Under Review", "Assigned", "Action Taken", "Closed"];
}
