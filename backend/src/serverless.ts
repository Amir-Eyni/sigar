import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'http';
import { AppModule } from './app.module';

/**
 * Serverless (Vercel) entry point for the NestJS API.
 *
 * The Express/Nest application is created once per cold start and reused for
 * every warm invocation, which keeps the database connection pool small.
 */
type RequestListener = (req: IncomingMessage, res: ServerResponse) => void;

let serverPromise: Promise<RequestListener> | null = null;

async function createServer(): Promise<RequestListener> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });

  app.setGlobalPrefix('api/v1');

  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (
        !origin ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error(`Not allowed by CORS: ${origin}`), false);
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  await app.init();

  return app.getHttpAdapter().getInstance() as RequestListener;
}

export function getServer(): Promise<RequestListener> {
  if (!serverPromise) {
    serverPromise = createServer().catch((error) => {
      // Allow the next invocation to retry a failed cold start.
      serverPromise = null;
      throw error;
    });
  }
  return serverPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const server = await getServer();
  server(req, res);
}
