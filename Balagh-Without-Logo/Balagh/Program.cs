// Import the application's data layer and the ASP.NET Core services used below.
using Balagh.Data;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Balagh.Models;
using Microsoft.AspNetCore.DataProtection;

// Create the application builder and load the framework's default configuration.
var builder = WebApplication.CreateBuilder(args);
// Keep the application's data-protection keys in its local data directory.
builder.Services.AddDataProtection().PersistKeysToFileSystem(
    new DirectoryInfo(Path.Combine(builder.Environment.ContentRootPath, "App_Data", "keys")));
// Register MVC controllers and validate antiforgery tokens on unsafe requests.
builder.Services.AddControllersWithViews(options =>
    options.Filters.Add(new Microsoft.AspNetCore.Mvc.AutoValidateAntiforgeryTokenAttribute()));
// JavaScript sends the request token in this header for POST requests.
builder.Services.AddAntiforgery(options => options.HeaderName = "X-CSRF-TOKEN");
// Configure cookie-based sign-in and the responses returned for denied access.
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.LoginPath = "/";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
// Register role checks, password hashing and the shared database service.
builder.Services.AddAuthorization();
builder.Services.AddSingleton<IPasswordHasher<Account>, PasswordHasher<Account>>();
builder.Services.AddSingleton<ReportDatabase>();
// Allow multipart requests large enough for a 50 MiB video plus form fields.
builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(options =>
    options.MultipartBodyLengthLimit = 52 * 1024 * 1024);
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 52 * 1024 * 1024);

// Build the request pipeline and initialize the local database before serving it.
var app = builder.Build();
app.Services.GetRequiredService<ReportDatabase>().Initialize(
    app.Services.GetRequiredService<IPasswordHasher<Account>>(),
    app.Environment.IsDevelopment(),
    Environment.GetEnvironmentVariable("BALAGH_ADMIN_PASSWORD"));
// Serve index.html by default, then handle static files and authenticated routes.
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

// Expose the entry-point type for possible integration testing.
public partial class Program { }
