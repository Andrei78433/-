import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { writeFile } from 'node:fs/promises';
import { HttpExceptionFilter } from './http-exception.filter';
import { createOpenApiDocument } from './openapi';
import { ProjectsModule } from './projects/projects.module';

async function bootstrap() {
  const app = await NestFactory.create(ProjectsModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { exposeUnsetFields: false },
    exceptionFactory: (errors) => new BadRequestException({
      errorCode: 'VALIDATION_ERROR',
      message: errors.flatMap(({ constraints }) => Object.values(constraints ?? {})).join('. '),
    }),
  }));
  app.useGlobalFilters(new HttpExceptionFilter());
  const document = createOpenApiDocument(app);
  if (process.argv.includes('--export-openapi')) {
    try {
      await writeFile('openapi.json', JSON.stringify(document, null, 2) + '\n', 'utf8');
    } finally {
      await app.close();
    }
    return;
  }
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: '/openapi.json', raw: ['json'] });
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
