using VehicleInventory.Domain.Models;
using VehicleInventory.Domain.Models.Enums;
using VehicleInventory.Infrastructure.Repositories; 

namespace VehicleInventory.Application.Services
{

    /// <summary>
    /// Provides operations for managing vehicles, including creation, retrieval, updating, and deletion. Implements the
    /// IVehicleService interface to interact with vehicle data stored in a MongoDB database.
    /// </summary>
    /// <remarks>
    /// VehicleService supports filtering and searching vehicles by various criteria such as make,
    /// model, year, price, mileage, transmission, and fuel type. All operations are performed asynchronously and are
    /// logged for traceability. This service is intended for use in applications that require persistent vehicle
    /// management and querying capabilities. Thread safety is ensured for database operations through the use of
    /// MongoDB's driver. For advanced scenarios, refer to the IVehicleService interface for additional contract
    /// details.
    /// </remarks>
    /// <comments>
    ///     What the SERVICE LAYER should do:
    ///         - Orchestrate business logic and data access for vehicle management operations.
    ///         - Talk to Persistence (e.g., MongoDB) and other external services as needed.
    ///         - Return DOMAIN MODELS, NOT DTOs. The service layer should return the core domain models (e.g., Vehicle) that represent the business entities in our application. It should not return DTOs, as those are meant for the API layer to shape the data for the client.
    ///         - Be easy to test.
    ///         
    ///     What the SERVICE LAYER should NOT do:
    ///         - Build Mongo filters inline everywhere. We can have helper methods or classes to build filters, but we should avoid having complex filter-building logic scattered throughout the service layer. This helps keep the service layer focused on business logic and makes it easier to maintain and test.
    ///         - Accept half a dozen overloads for creation.
    ///         - Leak Mongo details into its interface.
    ///         - Do async gymnastics (continueWith, etc.) everywhere. We can use async/await for better readability and maintainability, rather than using Task continuations everywhere. This helps keep the code cleaner and easier to understand.
    /// 
    /// </comments>

    //public class VehicleService : IVehicleService
    //{ 
    //    private readonly IMongoCollection<VehicleDocument> _vehicles;

    //    private readonly ILogger<IVehicleService> _logger;

    //    private static readonly ISettings _settings = new Settings();


    //    public VehicleService(MongoDbContext context, ILogger<IVehicleService> logger)
    //    { 
    //        _vehicles = (IMongoCollection<VehicleDocument>?)context.Vehicles;
    //        _logger = logger; 
    //    }

    //    public async Task<IReadOnlyList<Vehicle>> GetAsync(VehicleSearchCriteria searchCriteria)
    //    {
    //        var filterBuilder = Builders<VehicleDocument>.Filter;
    //        var filter = filterBuilder.Empty;
    //        if (!string.IsNullOrEmpty(searchCriteria.Make))
    //            filter &= filterBuilder.Eq(v => v.Make, searchCriteria.Make);
    //        if (!string.IsNullOrEmpty(searchCriteria.Model))
    //            filter &= filterBuilder.Eq(v => v.Model, searchCriteria.Model);
    //        if (searchCriteria.Year.HasValue)
    //            filter &= filterBuilder.Eq(v => v.Year, searchCriteria.Year.Value);
    //        if (searchCriteria.MinPrice.HasValue)
    //            filter &= filterBuilder.Gte(v => v.Price, searchCriteria.MinPrice.Value);
    //        if (searchCriteria.MaxPrice.HasValue)
    //            filter &= filterBuilder.Lte(v => v.Price, searchCriteria.MaxPrice.Value);
    //        if (searchCriteria.MinMileage.HasValue)
    //            filter &= filterBuilder.Gte(v => v.Mileage, searchCriteria.MinMileage.Value);
    //        if (searchCriteria.MaxMileage.HasValue)
    //            filter &= filterBuilder.Lte(v => v.Mileage, searchCriteria.MaxMileage.Value);
    //        if (searchCriteria.Transmission.HasValue)
    //            filter &= filterBuilder.Eq(v => v.Transmission, searchCriteria.Transmission.Value);
    //        if (searchCriteria.FuelType.HasValue)
    //            filter &= filterBuilder.Eq(v => v.FuelType, searchCriteria.FuelType.Value);
    //        var vehicleDocuments = await _vehicles.Find(filter).ToListAsync();
    //        _logger.LogInformation("Retrieved {Count} vehicles with search criteria: {@SearchCriteria}", vehicleDocuments.Count, searchCriteria);
    //        return vehicleDocuments.Select(MaptoDomain).ToList();
    //    }

    //            //public void AddVehicle(Vehicle vehicle)
    //            //{
    //            //    // Here you would add logic to save the vehicle to a database
    //            //    _logger.LogInformation("Vehicle added: {Make} {Model} ({Year})", vehicle.Make, vehicle.Model, vehicle.Year);
    //            //}

    //        //public async Task<IEnumerable<Vehicle>> GetAsync(string? make = null, string? model = null, int? year = null, decimal? minPrice = null, decimal? maxPrice = null, int? minMileage = null, int? maxMileage = null, Transmission? transmission = null, FuelType? fuelType = null)
    //        //{
    //        //    var filterBuilder = Builders<Vehicle>.Filter;
    //        //    var filter = filterBuilder.Empty;

    //        //    if (!string.IsNullOrEmpty(make))
    //        //        filter &= filterBuilder.Eq(v => v.Make, make);
    //        //    if (!string.IsNullOrEmpty(model))
    //        //        filter &= filterBuilder.Eq(v => v.Model, model);
    //        //    if (year.HasValue)
    //        //        filter &= filterBuilder.Eq(v => v.Year, year.Value);
    //        //    if (minPrice.HasValue)
    //        //        filter &= filterBuilder.Gte(v => v.Price, minPrice.Value);
    //        //    if (maxPrice.HasValue)
    //        //        filter &= filterBuilder.Lte(v => v.Price, maxPrice.Value);
    //        //    if (minMileage.HasValue)
    //        //        filter &= filterBuilder.Gte(v => v.Mileage, minMileage.Value);
    //        //    if (maxMileage.HasValue)
    //        //        filter &= filterBuilder.Lte(v => v.Mileage, maxMileage.Value);
    //        //    if (transmission.HasValue)
    //        //        filter &= filterBuilder.Eq(v => v.Transmission, transmission.Value);
    //        //    if (fuelType.HasValue)
    //        //        filter &= filterBuilder.Eq(v => v.FuelType, fuelType.Value);


    //        //    //_logger.LogInformation("Retrieving vehicles with filters - Make: {Make}, Model: {Model}, Year: {Year}, Price Range: {MinPrice}-{MaxPrice}, Mileage Range: {MinMileage}-{MaxMileage}, Transmission: {Transmission}, FuelType: {FuelType}",
    //        //        //make ?? "Any", model ?? "Any", year?.ToString() ?? "Any", minPrice?.ToString() ?? "Any", maxPrice?.ToString() ?? "Any", minMileage?.ToString() ?? "Any", maxMileage?.ToString() ?? "Any", transmission?.ToString() ?? "Any", fuelType?.ToString() ?? "Any");
    //        //    return await _vehicles.Find(filter).ToListAsync().ContinueWith(t =>
    //        //    {
    //        //        try
    //        //        {
    //        //            if (t.IsCompletedSuccessfully)
    //        //                _logger.LogInformation("Retrieved {Count} vehicles", t.Result.Count);
    //        //            else if (t.IsFaulted)
    //        //                _logger.LogError(t.Exception, "Failed to retrieve vehicles with filters - Make: {Make}, Model: {Model}, Year: {Year}, Price Range: {MinPrice}-{MaxPrice}, Mileage Range: {MinMileage}-{MaxMileage}, Transmission: {Transmission}, FuelType: {FuelType}",
    //        //                    make ?? "Any", model ?? "Any", year?.ToString() ?? "Any", minPrice?.ToString() ?? "Any", maxPrice?.ToString() ?? "Any", minMileage?.ToString() ?? "Any", maxMileage?.ToString() ?? "Any", transmission?.ToString() ?? "Any", fuelType?.ToString() ?? "Any");
    //        //            return t.Result!;
    //        //        }
    //        //        catch (Exception ex)
    //        //        {
    //        //            _logger.LogError(ex, "An error occurred while retrieving vehicles with filters - Make: {Make}, Model: {Model}, Year: {Year}, Price Range: {MinPrice}-{MaxPrice}, Mileage Range: {MinMileage}-{MaxMileage}, Transmission: {Transmission}, FuelType: {FuelType}",
    //        //                make ?? "Any", model ?? "Any", year?.ToString() ?? "Any", minPrice?.ToString() ?? "Any", maxPrice?.ToString() ?? "Any", minMileage?.ToString() ?? "Any", maxMileage?.ToString() ?? "Any", transmission?.ToString() ?? "Any", fuelType?.ToString() ?? "Any");
    //        //            throw;
    //        //        }
    //        //    }, TaskScheduler.Current);
    //        //}

    //        //public IEnumerable<Vehicle> GetVehicles()
    //        //{
    //        //    _logger.LogInformation("Retrieving all vehicles");
    //        //    return _vehicles;


    //        //    // Here you would add logic to retrieve vehicles from a database

    //        //}

    //        //public async Task<Vehicle?> GetVehicleByIdAsync(Guid id) => await _vehicles.Find(v => v.Id == id).FirstOrDefaultAsync();
    //    //        public async Task<Vehicle?> GetByIdAsync(Guid id)
    //    //{ 
    //    //    try
    //    //    {
    //    //        return await _vehicles.Find(v => v.Id == id).FirstOrDefaultAsync().ContinueWith(t =>
    //    //        { 
    //    //            if (t.IsCompletedSuccessfully)
    //    //                _logger.LogInformation("Retrieved vehicle with ID: {Id}", id);
    //    //            else if (t.IsFaulted)
    //    //                _logger.LogError(t.Exception, "Failed to retrieve vehicle with ID: {Id}", id);
    //    //            return t.Result!;
    //    //        }, TaskScheduler.Current);
    //    //    }
    //    //    catch (Exception ex)
    //    //    {
    //    //        _logger.LogError(ex, "Failed to retrieve vehicle with ID: {Id}", id);
    //    //        throw;

    //    //    }
    //    //}

    //   public async Task<Vehicle?> GetByIdAsync(Guid id)
    //    {
    //        var doc = await _vehicles.Find(v => v.Id == id).FirstOrDefaultAsync();
    //        return doc is null ? null : MapToDomain(doc);
    //    }
    //    public async Task<Vehicle> CreateAsync(Vehicle vehicle)
    //    {
    //        var doc = MapToDocument(vehicle);
    //        await _vehicles.InsertOneAsync(doc);
    //        _logger.LogInformation("Created vehicle {Id}", doc.Id);
    //        return vehicle;
    //    }

    //    public async Task<bool> DeleteAsync(Guid id)
    //    {
    //        var result = await _vehicles.DeleteOneAsync(v => v.Id == id);
    //        return result.DeletedCount > 0;
    //    }
    //    private static Vehicle MapToDomain(VehicleDocument doc) =>
    //    new(
    //        doc.Id,
    //        doc.Make,
    //        doc.Model,
    //        doc.Year,
    //        doc.Price,
    //        doc.Mileage,
    //        doc.Transmission,
    //        doc.FuelType,
    //        doc.ImageUrls,
    //        doc.MaintenanceRecords.Select(MapMaintenance).ToList()
    //    );

    //    private static VehicleDocument MapToDocument(Vehicle vehicle) =>
    //        new()
    //        {
    //            Id = vehicle.Id,
    //            Make = vehicle.Make,
    //            Model = vehicle.Model,
    //            Year = vehicle.Year,
    //            Price = vehicle.Price,
    //            Mileage = vehicle.Mileage,
    //            Transmission = vehicle.Transmission,
    //            FuelType = vehicle.FuelType,
    //            ImageUrls = vehicle.ImageUrls.ToList(),
    //            CreatedUtc = DateTime.UtcNow,
    //            UpdatedUtc = DateTime.UtcNow
    //        };

    //    //public Vehicle? GetById(Guid id)
    //    //{
    //    //    _logger.LogInformation("Retrieving vehicle with ID: {Id}", id);
    //    //    return _vehicles.FirstOrDefault(v => v.Id == id);
    //    //}

    //    //public async Task<Vehicle?> UpdateAsync(Guid id, Vehicle updatedVehicle)
    //    //{
    //    //    //Logger.LogInformation("Updating vehicle with ID: {Id}", id);
    //    //    var filter = Builders<Vehicle>.Filter.Eq(v => v.Id, id);
    //    //    var update = Builders<Vehicle>.Update
    //    //        .Set(v => v.Make, updatedVehicle.Make)
    //    //        .Set(v => v.Model, updatedVehicle.Model)
    //    //        .Set(v => v.Year, updatedVehicle.Year)
    //    //        .Set(v => v.Price, updatedVehicle.Price)
    //    //        .Set(v => v.Mileage, updatedVehicle.Mileage)
    //    //        .Set(v => v.Transmission, updatedVehicle.Transmission)
    //    //        .Set(v => v.FuelType, updatedVehicle.FuelType)
    //    //        .Set(v => v.ImageUrls, updatedVehicle.ImageUrls)
    //    //        .Set(v => v.MaintenanceRecords, updatedVehicle.MaintenanceRecords);
    //    //    var options = new FindOneAndUpdateOptions<Vehicle>
    //    //    {
    //    //        ReturnDocument = ReturnDocument.After
    //    //    };
    //    //    return await _vehicles.FindOneAndUpdateAsync(filter, update, options).ContinueWith(t =>
    //    //    {
    //    //        if (t.IsCompletedSuccessfully)
    //    //            _logger.LogInformation("Updated vehicle with ID: {Id}", id);
    //    //        else if (t.IsFaulted)
    //    //            _logger.LogError(t.Exception, "Failed to update vehicle with ID: {Id}", id);
    //    //        return t.Result!;
    //    //    }, TaskScheduler.Current);
    //    //}


    //    //public Vehicle? UpdateVehicle(Guid id, Vehicle updatedVehicle)
    //    //{
    //    //    _logger.LogInformation("Updating vehicle with ID: {Id}", id);
    //    //    var existingVehicle = _vehicles.FirstOrDefault(v => v.Id == id);
    //    //    if (existingVehicle == null)
    //    //    {
    //    //        return null;
    //    //    }
    //    //    // Update properties
    //    //    existingVehicle.Make = updatedVehicle.Make;
    //    //    existingVehicle.Model = updatedVehicle.Model;
    //    //    existingVehicle.Year = updatedVehicle.Year;
    //    //    existingVehicle.Price = updatedVehicle.Price;
    //    //    existingVehicle.Mileage = updatedVehicle.Mileage;
    //    //    existingVehicle.ImageUrls = updatedVehicle.ImageUrls;
    //    //    return existingVehicle;
    //    //}

    //    //public async Task<Vehicle> CreateAsync(string make, string model, int year, decimal price, int mileage, Transmission transmission, FuelType fuelType, List<string>? imageUrls = null)
    //    //{
    //    //    ArgumentException.ThrowIfNullOrEmpty(make);
    //    //    ArgumentException.ThrowIfNullOrEmpty(model);
    //    //    var vehicle = new Vehicle
    //    //    {
    //    //        Make = make,
    //    //        Model = model,
    //    //        Year = year,
    //    //        Price = price,
    //    //        Mileage = mileage,
    //    //        Transmission = transmission,
    //    //        FuelType = fuelType,
    //    //        ImageUrls = imageUrls ?? ["missing_image.png"],
    //    //        MaintenanceRecords = []
    //    //    };
    //    //    await _vehicles.InsertOneAsync(vehicle).ContinueWith(t =>
    //    //    { 
    //    //        if (t.IsCompletedSuccessfully)
    //    //            _logger.LogInformation("Created vehicle: {Make} {Model} ({Year})", make, model, year);
    //    //        else if (t.IsFaulted)
    //    //            _logger.LogError(t.Exception, "Failed to create vehicle: {Make} {Model} ({Year})", make, model, year);

    //    //    }, TaskScheduler.Current); 

    //    //    return vehicle;
    //    //}
    //    //public async Task<Vehicle> CreateAsync(Vehicle vehicle)
    //    //{
    //    //    ArgumentException.ThrowIfNullOrEmpty(vehicle.Make);
    //    //    ArgumentException.ThrowIfNullOrEmpty(vehicle.Model); 
    //    //    await _vehicles.InsertOneAsync(vehicle).ContinueWith(t =>
    //    //    {
    //    //        if (t.IsCompletedSuccessfully)
    //    //            _logger.LogInformation("Created vehicle: {Make} {Model} ({Year})", vehicle.Make, vehicle.Model, vehicle.Year);
    //    //        else if (t.IsFaulted)
    //    //            _logger.LogError(t.Exception, "Failed to create vehicle: {Make} {Model} ({Year})", vehicle.Make, vehicle.Model, vehicle.Year);
    //    //    }, TaskScheduler.Current);
    //    //    return vehicle;
    //    //}


    //    //public async Task<bool> DeleteAsync(Guid id)
    //    //{
    //    //    var filter = Builders<Vehicle>.Filter.Eq(v => v.Id, id);
    //    //    var result = await _vehicles.DeleteOneAsync(filter).ContinueWith(t =>
    //    //    {
    //    //        if (t.IsCompletedSuccessfully)
    //    //        {
    //    //            if (t.Result.DeletedCount > 0)
    //    //                _logger.LogInformation("Deleted vehicle with ID: {Id}", id);
    //    //            else
    //    //                _logger.LogInformation("No vehicle found to delete with ID: {Id}", id);
    //    //            return t.Result.DeletedCount > 0;
    //    //        }
    //    //        else if (t.IsFaulted) 
    //    //            _logger.LogError(t.Exception, "Failed to delete vehicle with ID: {Id}", id); 
    //    //        return false;
    //    //    }, TaskScheduler.Current);
    //    //    return result;
    //    //}

    //    //public bool DeleteVehicle(Guid id)
    //    //{
    //    //    var vehicle = _vehicles.FirstOrDefault(v => v.Id == id);
    //    //    if (vehicle == null)
    //    //    {
    //    //        Logger.LogInformation("Attempted to delete non-existent vehicle with ID: {Id}", id);
    //    //        return false;
    //    //    }
    //    //    _vehicles.Remove(vehicle);
    //    //    // Here you would add logic to delete the vehicle from a database

    //    //    Logger.LogInformation("Deleted vehicle with ID: {Id}", id);
    //    //    return true;
    //    //}

    //    //public Vehicle CreateVehicle(string make, string model, int year, decimal price, int mileage, Transmission transmission, FuelType fuelType, List<string>? imageUrls = null)
    //    //{
    //    //    ArgumentException.ThrowIfNullOrEmpty(make);
    //    //    ArgumentException.ThrowIfNullOrEmpty(model); 
    //    //    var vehicle = new Vehicle
    //    //    {
    //    //        Make = make,
    //    //        Model = model,
    //    //        Year = year,
    //    //        Price = price,
    //    //        Mileage = mileage,
    //    //        Transmission = transmission,
    //    //        FuelType = fuelType,
    //    //        ImageUrls = imageUrls ?? ["missing_image.png"]
    //    //    };
    //    //    Logger.LogInformation($"Created vehicle: {make} {model} {year} {price})");
    //    //    return vehicle;
    //    //}

    //    //public Task<bool> DeleteVehicleAsync(Guid id)
    //    //{
    //    //    throw new NotImplementedException();
    //    //}
    //}

    public class VehicleService : IVehicleService
    {
        private readonly IVehicleRepository _repo;

        public VehicleService(IVehicleRepository repo)
        {
            _repo = repo;
        }

        public Task<IReadOnlyList<Vehicle>> SearchAsync(VehicleSearchCriteria criteria)
            => _repo.SearchAsync(criteria);

        public Task<Vehicle?> GetByIdAsync(Guid id)
            => _repo.GetByIdAsync(id);

        public async Task<Vehicle> CreateAsync(Vehicle vehicle)
        {
            await _repo.CreateAsync(vehicle);
            return vehicle;
        }

        public async Task<Vehicle> CreateAsync(string make, string model, int year, decimal price, int mileage, Transmission transmission, FuelType fuelType, List<string>? imageUrls = null, List<MaintenanceRecord>? maintenanceRecords = null)
        {
            var vehicle = new Vehicle(
                Guid.NewGuid(),
                make,
                model,
                year,
                price,
                mileage,
                transmission,
                fuelType,
                imageUrls ?? ["missing_image.png"],
                maintenanceRecords ?? []
            );
            await _repo.CreateAsync(vehicle);
            return vehicle;
        }
        public async Task<Vehicle?> UpdateAsync(Guid id, Vehicle updatedVehicle)
        {
            var existing = await _repo.GetByIdAsync(id);
            if (existing is null) return null;

            updatedVehicle.Id = id;

            await _repo.UpdateAsync(updatedVehicle);
            return updatedVehicle;
        }

        public Task<bool> DeleteAsync(Guid id)
            => _repo.DeleteAsync(id);
    }
}
