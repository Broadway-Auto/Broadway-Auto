using System.Collections.Concurrent;
using VehicleInventory.Application.Services;

namespace VehicleInventory.API.Middleware;

/// <summary>Updates LastSeenAtUtc for authenticated admins (throttled per username).</summary>
public class AdminActivityMiddleware
{
    private static readonly ConcurrentDictionary<string, long> LastTouchTicks = new();
    private const int ThrottleMs = 60_000;

    private readonly RequestDelegate _next;

    public AdminActivityMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IAdminUserRepository adminUsers)
    {
        await _next(context);

        if (context.User.Identity?.IsAuthenticated != true) return;
        if (!context.User.IsInRole("Admin")) return;

        var name = context.User.Identity?.Name;
        if (string.IsNullOrWhiteSpace(name)) return;

        if (context.Response.StatusCode >= 400) return;

        var now = Environment.TickCount64;
        if (LastTouchTicks.TryGetValue(name, out var prev) && now - prev < ThrottleMs)
            return;

        LastTouchTicks[name] = now;
        try
        {
            await adminUsers.TouchLastSeenByUsernameAsync(name, context.RequestAborted);
        }
        catch
        {
            // ignore — presence tracking is best-effort
        }
    }
}
