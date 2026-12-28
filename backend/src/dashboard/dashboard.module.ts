import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WishlistItemEntity } from '../wishlist/wishlist-item.entity.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([WishlistItemEntity])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
