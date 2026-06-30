using System.ComponentModel.DataAnnotations;

namespace VehicleInventory.API.Contracts.Requests;

public class UpdateDealershipSettingsRequest
{
    [Range(0, 99999)]
    public decimal DocumentationFee { get; set; }
}
