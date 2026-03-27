# Build from repo: docker build -t broadway-api -f backend/VehicleInventory/Dockerfile backend/VehicleInventory
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY VehicleInventory.csproj .
RUN dotnet restore VehicleInventory.csproj
COPY . .
RUN dotnet publish VehicleInventory.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://0.0.0.0:8080
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "VehicleInventory.dll"]
