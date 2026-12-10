using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VehicleInventory.Application.Services;
using VehicleInventory.Domain.Models;
using VehicleInventory.API;

namespace VehicleInventory.API.Controllers;

[ApiController]
[Asp.Versioning.ApiVersionAttribute("1.0")]
[Route("api/v{version:apiVersion}/administration")]
public class AdministrationController : ControllerBase
{
    public const int OnlineThresholdMinutes = 5;

    private readonly IAdminUserRepository _admins;
    private readonly IAdminAuditLogRepository _auditLogs;
    private readonly IAdminAuditService _audit;

    public AdministrationController(
        IAdminUserRepository admins,
        IAdminAuditLogRepository auditLogs,
        IAdminAuditService audit)
    {
        _admins = admins;
        _auditLogs = auditLogs;
        _audit = audit;
    }

    private string Actor => User.Identity?.Name ?? "";

    /// <summary>List admin users with presence hints (all authenticated admins).</summary>
    [HttpGet("users")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ListUsers(CancellationToken cancellationToken)
    {
        var list = await _admins.ListAllAsync(cancellationToken);
        var now = DateTime.UtcNow;
        var threshold = TimeSpan.FromMinutes(OnlineThresholdMinutes);
        var dtos = list.Select(u => new AdminUserListDto(
            u.Id,
            u.Username,
            u.Role,
            u.CreatedAtUtc,
            u.LastSeenAtUtc,
            u.LastSeenAtUtc.HasValue && now - u.LastSeenAtUtc.Value <= threshold
        )).ToList();

        return Ok(new AdminUsersResponse(dtos, OnlineThresholdMinutes));
    }

    [HttpGet("audit-log")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AuditLog([FromQuery] int take = 100, CancellationToken cancellationToken = default)
    {
        var rows = await _auditLogs.ListRecentAsync(take, cancellationToken);
        return Ok(rows.Select(r => new AuditLogEntryDto(
            r.Id,
            r.AtUtc,
            r.ActorUsername,
            r.Action,
            r.EntityType,
            r.EntityId,
            r.Summary)));
    }

    [HttpDelete("users/{id}")]
    [Authorize(Policy = "OwnerOnly")]
    public async Task<IActionResult> DeleteUser(string id, CancellationToken cancellationToken)
    {
        var target = await _admins.FindByIdAsync(id, cancellationToken);
        if (target is null) return NotFound(new { message = "User not found." });

        if (string.Equals(target.Username, Actor, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "You cannot delete your own account." });

        if (AdminRoles.IsOwner(target.Role))
        {
            var owners = await _admins.CountOwnersAsync(cancellationToken);
            if (owners <= 1)
                return BadRequest(new { message = "Cannot delete the last Owner." });
        }

        var ok = await _admins.DeleteByIdAsync(id, cancellationToken);
        if (!ok) return NotFound();

        _audit.Log(Actor, AuditActions.AdminUserDeleted, "AdminUser", id, target.Username);
        return NoContent();
    }

    [HttpPut("users/{id}/password")]
    [Authorize(Policy = "OwnerOnly")]
    public async Task<IActionResult> SetPassword(string id, [FromBody] SetPasswordRequest? body, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(body?.NewPassword) || body.NewPassword.Length < 8)
            return BadRequest(new { message = "New password must be at least 8 characters." });

        var target = await _admins.FindByIdAsync(id, cancellationToken);
        if (target is null) return NotFound(new { message = "User not found." });

        var hash = BCrypt.Net.BCrypt.HashPassword(body.NewPassword);
        await _admins.UpdatePasswordHashAsync(id, hash, cancellationToken);
        _audit.Log(Actor, AuditActions.AdminPasswordSet, "AdminUser", id, target.Username);
        return Ok(new { message = "Password updated." });
    }

    [HttpPut("users/{id}/role")]
    [Authorize(Policy = "OwnerOnly")]
    public async Task<IActionResult> SetRole(string id, [FromBody] SetRoleRequest? body, CancellationToken cancellationToken)
    {
        var newRole = AdminRoles.NormalizeOrDefault(body?.Role);
        var target = await _admins.FindByIdAsync(id, cancellationToken);
        if (target is null) return NotFound(new { message = "User not found." });

        if (AdminRoles.IsOwner(target.Role) && newRole == AdminRoles.Admin)
        {
            var owners = await _admins.CountOwnersAsync(cancellationToken);
            if (owners <= 1)
                return BadRequest(new { message = "Cannot demote the last Owner." });
        }

        await _admins.UpdateRoleAsync(id, newRole, cancellationToken);
        _audit.Log(Actor, AuditActions.AdminRoleChanged, "AdminUser", id, $"{target.Username} → {newRole}");
        return Ok(new { message = "Role updated." });
    }
}

public record AdminUserListDto(
    string Id,
    string Username,
    string Role,
    DateTime CreatedAtUtc,
    DateTime? LastSeenAtUtc,
    bool IsOnline);

public record AdminUsersResponse(IReadOnlyList<AdminUserListDto> Users, int OnlineThresholdMinutes);

public record AuditLogEntryDto(
    string Id,
    DateTime AtUtc,
    string ActorUsername,
    string Action,
    string? EntityType,
    string? EntityId,
    string? Summary);

public class SetPasswordRequest
{
    public string? NewPassword { get; set; }
}

public class SetRoleRequest
{
    public string? Role { get; set; }
}
