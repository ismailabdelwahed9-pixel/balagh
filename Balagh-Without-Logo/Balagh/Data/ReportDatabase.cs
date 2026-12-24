using Balagh.Models;
using Microsoft.AspNetCore.Identity;
using System.Globalization;

namespace Balagh.Data;

// Own the SQLite path and the directory containing uploaded videos.
public class ReportDatabase
{
    private readonly string path;
    public string VideoDirectory { get; }
    public ReportDatabase(IWebHostEnvironment environment)
    {
        var directory = Path.Combine(environment.ContentRootPath, "App_Data");
        Directory.CreateDirectory(directory);
        VideoDirectory = Path.Combine(directory, "videos");
        Directory.CreateDirectory(VideoDirectory);
        path = Path.Combine(directory, "balagh.sqlite");
    }
    // Open a short-lived connection for each database operation.
    private Sqlite Open() => new(path);
    // Create missing tables and seed the administrator when a startup password exists.
    public void Initialize(IPasswordHasher<Account> hasher, bool development, string? adminPassword)
    {
        using var db = Open();
        // Accounts store a unique email, a password hash and a role.
        db.Query("""
            CREATE TABLE IF NOT EXISTS accounts (
              id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
              password_hash TEXT NOT NULL, role TEXT NOT NULL)
            """);
        // Reports store incident details and references to optional files.
        db.Query("""
            CREATE TABLE IF NOT EXISTS reports (
              id INTEGER PRIMARY KEY, reference TEXT NOT NULL UNIQUE, category TEXT NOT NULL,
              incident_date TEXT NOT NULL, governorate TEXT NOT NULL, location TEXT NOT NULL,
              description TEXT, account_id INTEGER, status TEXT NOT NULL, created TEXT NOT NULL,
              video_name TEXT, video_file TEXT, video_type TEXT,
              latitude TEXT, longitude TEXT, location_accuracy TEXT)
            """);
        // Keep existing local databases usable when upgrading the project.
        var columns = db.Query("PRAGMA table_info(reports)").Select(row => row["name"]).ToHashSet();
        foreach (var column in new[] { "latitude", "longitude", "location_accuracy" })
            if (!columns.Contains(column)) db.Query($"ALTER TABLE reports ADD COLUMN {column} TEXT");
        // Each status event belongs to a report through its numeric ID.
        db.Query("""
            CREATE TABLE IF NOT EXISTS status_events (
              id INTEGER PRIMARY KEY, report_id INTEGER NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL)
            """);
        adminPassword ??= development ? "BalaghDemo2026!" : null;
        if (!string.IsNullOrWhiteSpace(adminPassword) &&
            db.Query("SELECT id FROM accounts WHERE email = ?1", "admin@balagh.test").Count == 0)
        {
            var account = new Account(0, "Demo Admin", "admin@balagh.test", "", "Admin");
            db.Query("INSERT INTO accounts(name,email,password_hash,role) VALUES(?1,?2,?3,?4)",
                account.Name, account.Email, hasher.HashPassword(account, adminPassword), account.Role);
        }
    }
    // Normalize email before looking up an account.
    public Account? FindAccount(string email)
    {
        using var db = Open();
        var row = db.Query("SELECT * FROM accounts WHERE email = ?1", email.Trim().ToLowerInvariant()).FirstOrDefault();
        return row is null ? null : new(long.Parse(row["id"]!), row["name"]!, row["email"]!, row["password_hash"]!, row["role"]!);
    }
    // Insert a new Citizen account and return its assigned ID.
    public Account CreateAccount(string name, string email, string hash)
    {
        using var db = Open();
        db.Query("INSERT INTO accounts(name,email,password_hash,role) VALUES(?1,?2,?3,'Citizen')",
            name.Trim(), email.Trim().ToLowerInvariant(), hash);
        return new(db.LastId, name.Trim(), email.Trim().ToLowerInvariant(), hash, "Citizen");
    }
    // Save a report and its first status event in one transaction.
    public string CreateReport(ReportInput input, string? accountId, string? videoName, string? videoFile, string? videoType)
    {
        using var db = Open();
        // Generate a reference citizens can use in the tracking form.
        var reference = "BLG-" + Guid.NewGuid().ToString("N")[..16].ToUpperInvariant();
        var now = DateTimeOffset.UtcNow.ToString("O");
        db.Query("BEGIN");
        try
        {
            // Numbered placeholders are filled with the values after the SQL string.
            // Coordinates use invariant formatting to keep decimal points consistent.
            db.Query("""
                INSERT INTO reports(reference,category,incident_date,governorate,location,description,
                  account_id,status,created,video_name,video_file,video_type,latitude,longitude,location_accuracy)
                VALUES(?1,?2,?3,?4,?5,?6,?7,'Submitted',?8,?9,?10,?11,?12,?13,?14)
                """, reference, input.Category, input.IncidentDate!.Value.ToString("yyyy-MM-dd"),
                input.Governorate, input.Location.Trim(), input.Description?.Trim(), accountId, now,
                videoName, videoFile, videoType,
                input.Latitude?.ToString("R", CultureInfo.InvariantCulture),
                input.Longitude?.ToString("R", CultureInfo.InvariantCulture),
                input.LocationAccuracy?.ToString("R", CultureInfo.InvariantCulture));
            var id = db.LastId.ToString();
            db.Query("INSERT INTO status_events(report_id,status,created) VALUES(?1,'Submitted',?2)", id, now);
            db.Query("COMMIT");
        }
        catch { db.Query("ROLLBACK"); throw; }
        return reference;
    }
    // Return the newest reports first for the staff dashboard.
    public List<Dictionary<string, string?>> Reports()
    {
        using var db = Open();
        return db.Query("SELECT * FROM reports ORDER BY id DESC");
    }
    // Find one report by its public reference, or return null when absent.
    public Dictionary<string, string?>? Report(string reference)
    {
        using var db = Open();
        return db.Query("SELECT * FROM reports WHERE reference = ?1", reference).FirstOrDefault();
    }
    // Read the timeline in the order events were inserted.
    public List<Dictionary<string, string?>> Events(string id)
    {
        using var db = Open();
        return db.Query("SELECT status,created FROM status_events WHERE report_id = ?1 ORDER BY id", id);
    }
    // Update the current status and append an event together.
    public bool UpdateStatus(string reference, string status)
    {
        using var db = Open();
        db.Query("BEGIN IMMEDIATE");
        try
        {
            var row = db.Query("SELECT id,status FROM reports WHERE reference = ?1", reference).FirstOrDefault();
            if (row is null) { db.Query("ROLLBACK"); return false; }
            // Avoid adding a duplicate event when the status is unchanged.
            if (row["status"] != status)
            {
                db.Query("UPDATE reports SET status = ?1 WHERE id = ?2", status, row["id"]);
                db.Query("INSERT INTO status_events(report_id,status,created) VALUES(?1,?2,?3)",
                    row["id"], status, DateTimeOffset.UtcNow.ToString("O"));
            }
            db.Query("COMMIT");
            return true;
        }
        catch { db.Query("ROLLBACK"); throw; }
    }
}
