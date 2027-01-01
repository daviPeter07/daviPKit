import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { env } from './shared/env.js';

const app = setupApp(await NestFactory.create(AppModule));
await app.listen(env.PORT);
