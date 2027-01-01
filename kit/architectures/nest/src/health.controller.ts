import { Controller, Get } from '@nestjs/common';
import { Public } from './modules/auth/permissions.js'; // dp:auth
import { PrismaService } from './shared/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public() // dp:auth
  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
