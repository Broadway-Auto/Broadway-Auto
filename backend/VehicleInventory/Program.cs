using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using VehicleInventory.API.Middleware;
using VehicleInventory.Application.Services;
using VehicleInventory.Domain.Models;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Repositories;
using VehicleInventory.Infrastructure.Services;
using VehicleInventory.Infrastructure.Settings;
using ApiVersion = Asp.Versioning.ApiVersion;

var builder = WebApplication.CreateBuilder(args);

// Keep short JWT claim names (e.g. admin_role, username) instead of mapped URIs so clients can read the payload.
JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();
JwtSecurityTokenHandler.DefaultOutboundClaimTypeMap.Clear();

// Local `dotnet run` uses Development (see launchSettings.json). Next.js dev runs on localhost:3000
// but the API picks the Mongo database from this process only. Pin the dev DB name here so it
// wins over user secrets / older config that pointed at production. To run the API against the
// production database locally, start with ASPNETCORE_ENVIRONMENT=Production (or Staging).
if (builder.Environment.IsDevelopment())
{
    builder.Configuration.AddInMemoryCollection(
        new Dictionary<string, string?> { ["MongoDb:DatabaseName"] = "VehicleInventoryDev" });
}

// Allow request body up to 50 MB for multi-file image uploads (Kestrel default is ~28.6 MB).
builder.WebHost.ConfigureKestrel(serverOptions =>
{
    serverOptions.Limits.MaxRequestBodySize = 50 * 1024 * 1024;
});

// Add services to the container.

#region Controllers
builder.Services.AddControllers();

// Allow multipart form uploads up to 50 MB (multiple vehicle images).
builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 50 * 1024 * 1024;
    options.ValueCountLimit = 2048;
});

#endregion


#region API Versioning
builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(1, 0);
    options.AssumeDefaultVersionWhenUnspecified = true;
    options.ReportApiVersions = true;
})
    .AddApiExplorer(options =>
{
    options.GroupNameFormat = "'v'VVV";
    options.SubstituteApiVersionInUrl = true;
});

#endregion


#region Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "Vehicle Inventory API",
        Version = "v1",
        Description = "An API for managing a vehicle inventory system."
    });
});

#endregion


#region CORS
var defaultDevOrigins = new[]
{
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://localhost:3000",
    "https://127.0.0.1:3000",
};
var extraOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? Array.Empty<string>();
var corsOrigins = defaultDevOrigins
    .Concat(extraOrigins.Where(static o => !string.IsNullOrWhiteSpace(o)))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(corsOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

#endregion


#region MongoDB
builder.Services.Configure<MongoSettings>(builder.Configuration.GetSection("MongoDb"));
builder.Services.AddSingleton<MongoDbContext>();

#endregion

#region Auth (JWT + Admin users in DB)
builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection(JwtSettings.SectionName));
builder.Services.Configure<AdminSeedSettings>(builder.Configuration.GetSection(AdminSeedSettings.SectionName));

var jwtSettings = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>() ?? new JwtSettings();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            NameClaimType = ClaimTypes.Name,
            RoleClaimType = ClaimTypes.Role,
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.SecretKey ?? "")),
            ClockSkew = TimeSpan.Zero
        };
    });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("OwnerOnly", policy =>
        policy.RequireClaim("admin_role", AdminRoles.Owner));
});

#endregion


#region Application Services
builder.Services.AddScoped<IVehicleRepository, VehicleRepository>();
builder.Services.AddScoped<IVehicleSaveRepository, VehicleSaveRepository>();
builder.Services.AddScoped<IAboutSiteRepository, AboutSiteRepository>();
builder.Services.AddScoped<IDealershipSettingsRepository, DealershipSettingsRepository>();
builder.Services.AddScoped<IVehicleService, VehicleService>();
builder.Services.AddScoped<IImageStorageService, GridFSImageStorageService>();
builder.Services.AddScoped<IAdminUserRepository, AdminUserRepository>();
builder.Services.AddScoped<IAdminAuditLogRepository, AdminAuditLogRepository>();
builder.Services.AddSingleton<IAdminAuditService, AdminAuditService>();
builder.Services.AddHostedService<AdminLegacyRoleBootstrap>();
builder.Services.Configure<ContactEmailSettings>(builder.Configuration.GetSection(ContactEmailSettings.SectionName));
builder.Services.AddScoped<IContactNotificationService, ContactEmailService>();
var app = builder.Build();

#endregion


#region Middleware and HTTP Pipeline
if (app.Environment.IsDevelopment())
{ 
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "Vehicle Inventory API v1");
    });
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

app.UseCors("Frontend");
// HTTPS redirection disabled so the frontend can call http://localhost:5216 directly without
// a 307 redirect (redirect responses don't include CORS headers, so the browser blocks them).
// In production, put the API behind HTTPS at the reverse proxy / load balancer.


#region Static Files for Vehicle Images

// Serve uploaded vehicle images at /uploads/*
var uploadsPath = Path.Combine(app.Environment.ContentRootPath, "uploads");
Directory.CreateDirectory(uploadsPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(uploadsPath),
    RequestPath = "/uploads"
});

#endregion

app.UseAuthentication();
app.UseMiddleware<AdminActivityMiddleware>();
app.UseAuthorization();

app.MapControllers();

#endregion


#region Simple Test Endpoints

// This adds a simple 'ping' get api.
app.MapGet("/ping", () => "pong");

// Health at root (Docker/K8s style) and under /api/v1 for monitors that expect the same prefix as REST routes.
static IResult HealthJson() => Results.Ok(new { Status = "Healthy" });
app.MapGet("/health", HealthJson);
app.MapGet("/api/v1/health", HealthJson);

#endregion


app.Run();
