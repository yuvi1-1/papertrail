import 'reflect-metadata';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { today } from './clock.js';
import { PORT } from './config.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });

// Serve the built React app. Any address that isn't /api gets index.html,
// and React Router shows the right page.
const web = resolve('dist/web');
app.useStaticAssets(web);
app.getHttpAdapter().getInstance().get(/^\/(?!api\/)/, (_request: Request, response: Response) => {
  response.sendFile('index.html', { root: web });
});

await app.listen(PORT);
console.log(`PaperTrail is running at http://localhost:${PORT} (today is ${today()})`);
