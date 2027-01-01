import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { AuthModule } from './modules/auth/auth.module.js'; // dp:auth
import { ProductsModule } from './modules/products/products.module.js';
import { PrismaModule } from './shared/prisma.service.js';

@Module({
  imports: [PrismaModule, AuthModule, ProductsModule], // dp:auth
  // dp:no-auth| imports: [PrismaModule, ProductsModule],
  controllers: [HealthController],
})
export class AppModule {}
