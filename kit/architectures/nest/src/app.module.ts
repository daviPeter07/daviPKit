import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { ProductsModule } from './modules/products/products.module.js';
import { PrismaModule } from './shared/prisma.service.js';

@Module({
  imports: [PrismaModule, ProductsModule],
  controllers: [HealthController],
})
export class AppModule {}
