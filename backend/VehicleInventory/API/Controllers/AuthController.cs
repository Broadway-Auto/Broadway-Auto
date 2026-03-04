using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Settings;

namespace VehicleInventory.API.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/auth")]
public class AuthController : ControllerBase
{
    private readonly IAdminUserRepository _adminUsers;
    private readonly JwtSettings _jwt;
    private readonly IWebHostEnvironment _env;
    private readonly AdminSeedSettings _seedSettings;

    public AuthController(
        IAdminUserRepository adminUsers,
        IOptions<JwtSettings> jwt,
        IWebHostEnvironment env,
        IOptions<AdminSeedSettings> seedSettings)
    {
        _adminUsers = adminUsers;
        _jwt = jwt.Value;
        _env = env;
        _seedSettings = seedSettings.Value;
    }

    private string GenerateJwt(string username)
    {
        var key = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(_jwt.SecretKey ?? ""));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expires = DateTime.UtcNow.AddMinutes(_jwt.ExpirationMinutes);

        var claims = new[]
        {
            new Claim(ClaimTypes.Name, username),
            new Claim(ClaimTypes.Role, "Admin")
        };

        var token = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            expires: expires,
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    /// <summary>
    /// Generate a BCrypt hash for a password (Development only). Useful when adding admins via Compass.
    /// </summary>
    [HttpPost("hash-password")]
    public IActionResult HashPassword([FromBody] HashRequest? request)
    {
        if (!_env.IsDevelopment())
            return NotFound();
        var password = request?.Password;
        if (string.IsNullOrEmpty(password))
            return BadRequest(new { message = "Send { \"password\": \"yourpassword\" }." });
        var hash = BCrypt.Net.BCrypt.HashPassword(password);
        return Ok(new { hash });
    }

    /// <summary>
    /// One-time seed: create the first admin when there are no admins yet. Requires AdminSeed:SecretKey in config to match.
    /// After this, use POST /api/v1/auth/admin-users (as an existing admin) to add more admins.
    /// </summary>
    [HttpPost("seed-admin")]
    public async Task<IActionResult> SeedAdmin([FromBody] SeedAdminRequest? request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.SecretKey) || string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
            return BadRequest(new { message = "Send secretKey, username, and password." });

        if (string.IsNullOrEmpty(_seedSettings.SecretKey))
            return StatusCode(500, new { message = "AdminSeed:SecretKey is not configured. Set it in User Secrets to enable seeding the first admin." });

        if (request.SecretKey.Trim() != _seedSettings.SecretKey)
            return Unauthorized(new { message = "Invalid secret key." });

        var count = await _adminUsers.CountAsync(cancellationToken);
        if (count > 0)
            return BadRequest(new { message = "At least one admin already exists. Use an existing admin to add more via POST /api/v1/auth/admin-users." });

        var username = request.Username.Trim();
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        await _adminUsers.CreateAsync(username, passwordHash, cancellationToken);
        return Ok(new { message = "First admin created. You can now log in with this username and password." });
    }

    /// <summary>
    /// Admin login. Returns a JWT for use in Authorization: Bearer header. Admins are stored in the database and can log in from anywhere.
    /// </summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.Username) || string.IsNullOrWhiteSpace(request.Password))
            return BadRequest(new { message = "Username and password are required." });

        var user = await _adminUsers.FindByUsernameAsync(request.Username.Trim(), cancellationToken);
        if (user == null)
            return Unauthorized(new { message = "Invalid username or password." });

        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid username or password." });

        var token = GenerateJwt(user.Username);
        var expiresIn = TimeSpan.FromMinutes(_jwt.ExpirationMinutes);
        return Ok(new
        {
            token,
            expiresInSeconds = (int)expiresIn.TotalSeconds
        });
    }

    /// <summary>
    /// Create a new admin user. Requires an existing admin to be logged in. New admins can log in from anywhere with their username and password.
    /// </summary>
    [HttpPost("admin-users")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateAdminUser([FromBody] CreateAdminRequest? request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request?.Username) || string.IsNullOrWhiteSpace(request.Password))
            return BadRequest(new { message = "Username and password are required." });

        if (request.Password.Length < 8)
            return BadRequest(new { message = "Password must be at least 8 characters." });

        var username = request.Username.Trim();
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        try
        {
            await _adminUsers.CreateAsync(username, passwordHash, cancellationToken);
            return Ok(new { message = $"Admin '{username}' created. They can log in from anywhere with this username and password." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}

public class LoginRequest
{
    public string Username { get; set; } = "";
    public string Password { get; set; } = "";
}

public class HashRequest
{
    public string? Password { get; set; }
}

public class SeedAdminRequest
{
    public string? SecretKey { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
}

public class CreateAdminRequest
{
    public string? Username { get; set; }
    public string? Password { get; set; }
}
