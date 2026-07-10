using PayFlow.Application.DTOs.Dashboard;

namespace PayFlow.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync();
}
