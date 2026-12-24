using System.Security.Claims;
using Balagh.Data;
using Balagh.Models;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace Balagh.Controllers;

// Group account endpoints under /api/account and enable automatic model validation.
[ApiController, Route("api/account")]
public class AccountController(ReportDatabase database, IPasswordHasher<Account> hasher, IAntiforgery antiforgery) : ControllerBase
{
    // Return the current identity and a request token for subsequent POSTs.
    [HttpGet("session")]
    public IActionResult Session()
    {
        var token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken;
        return Ok(new { token, authenticated = User.Identity?.IsAuthenticated == true,
            name = User.Identity?.Name, role = User.FindFirstValue(ClaimTypes.Role) });
    }
    // Create a Citizen account, then sign the new user in.
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Name)) return BadRequest(new { message = "Enter your name." });
        if (database.FindAccount(input.Email) is not null) return Conflict(new { message = "This email is already registered." });
        // The hasher receives an account object before the database assigns its ID.
        var placeholder = new Account(0, input.Name, input.Email, "", "Citizen");
        var account = database.CreateAccount(input.Name, input.Email, hasher.HashPassword(placeholder, input.Password));
        await SignIn(account);
        return Ok(new { name = account.Name, role = account.Role });
    }
    // Look up the account and compare the supplied password with its stored hash.
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginInput input)
    {
        var account = database.FindAccount(input.Email);
        if (account is null || hasher.VerifyHashedPassword(account, account.PasswordHash, input.Password) == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Email or password is incorrect." });
        await SignIn(account);
        return Ok(new { name = account.Name, role = account.Role });
    }
    // Remove the authentication cookie for the current browser session.
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok();
    }
    // Build the identity claims that ASP.NET Core uses for later requests.
    private Task SignIn(Account account)
    {
        var identity = new ClaimsIdentity(new[] {
            new Claim(ClaimTypes.NameIdentifier, account.Id.ToString()),
            new Claim(ClaimTypes.Name, account.Name),
            new Claim(ClaimTypes.Role, account.Role)
        }, CookieAuthenticationDefaults.AuthenticationScheme);
        return HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity));
    }
}
