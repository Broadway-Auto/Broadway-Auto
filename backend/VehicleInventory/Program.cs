using VehicleInventory.API.Middleware;
using VehicleInventory.Application.Services;
using VehicleInventory.Infrastructure.Persistence;
using VehicleInventory.Infrastructure.Repositories;
using VehicleInventory.Infrastructure.Settings;
using ApiVersion = Asp.Versioning.ApiVersion;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

#region Controllers
builder.Services.AddControllers();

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
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173", // Vite dev server
                "http://localhost:3000", // React / Next.js dev server
                "http://127.0.0.1:3000"
            )
              .AllowAnyHeader()
              .AllowAnyMethod();
    });

    //options.AddPolicy("DevCors", policy =>
    //{
    //    policy.WithOrigins(
    //            "http://localhost:5173", // Vite dev server
    //            "http://localhost:3000" // React dev server
    //        )
    //          .AllowAnyMethod()
    //          .AllowAnyHeader();
    //});
});

#endregion


#region MongoDB
builder.Services.Configure<MongoSettings>(builder.Configuration.GetSection("MongoDb"));
builder.Services.AddSingleton<MongoDbContext>();

#endregion


#region Application Services
builder.Services.AddScoped<IVehicleRepository, VehicleRepository>();
builder.Services.AddScoped<IVehicleService, VehicleService>();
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

app.UseHttpsRedirection();
app.UseCors("Frontend"); 
//app.UseCors("DevCors");

app.UseAuthorization();

app.MapControllers();

#endregion


#region Simple Test Endpoints

// This adds a simple 'ping' get api.
app.MapGet("/ping", () => "pong");

// This adds a simple 'health' get api that returns a JSON response indicating the service is healthy.
app.MapGet("/health", () => Results.Ok(new { Status = "Healthy" }));

#endregion


app.Run();
