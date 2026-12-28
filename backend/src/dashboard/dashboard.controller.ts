import { Controller, Get, SerializeOptions } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { dashboardSummarySchema, type DashboardSummary } from '@travellist/shared';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: '收藏統計與最近新增' })
  @ApiOkResponse({ standardSchema: dashboardSummarySchema })
  @SerializeOptions({ schema: dashboardSummarySchema })
  getSummary(@CurrentUserId() userId: number): Promise<DashboardSummary> {
    return this.dashboard.getSummary(userId);
  }
}
