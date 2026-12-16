import 'reflect-metadata'
import { ValidationPipe, type INestApplication } from '@nestjs/common'
import { HttpAdapterHost, NestFactory } from '@nestjs/core'
import { ExpressAdapter } from '@nestjs/platform-express'
import express, { type Express } from 'express'
import { AppModule } from './app.module.js'
import { AllExceptionsFilter } from './common/all-exceptions.filter.js'
import { ResponseEnvelopeInterceptor } from './common/response-envelope.interceptor.js'
import { validationExceptionFactory } from './common/validation-exception.factory.js'

const API_PREFIX = 'api'

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  )
  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor())
  app.useGlobalFilters(new AllExceptionsFilter(app.get(HttpAdapterHost)))
}

export async function createApp(): Promise<Express> {
  const expressApp = express()
  expressApp.disable('x-powered-by')
  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp))
  configureApp(app)
  await app.init()
  return expressApp
}
