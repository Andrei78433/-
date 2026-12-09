import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule, getSchemaPath } from '@nestjs/swagger';
import { CreateProjectDto, ProjectPageDto, ProjectResponseDto, UpdateProjectDto } from './projects/project.dto';

const createExample = {
  name: 'StudyFlow',
  description: 'Система керування навчальними проєктами',
  status: 'active',
  ownerId: 1,
};
const { ownerId: _ownerId, ...projectFields } = createExample;
const projectExample = { id: 1, ...projectFields, createdAt: '2026-09-23T10:00:00.000Z' };

function json(description: string, schema: object, example: unknown) {
  return { description, content: { 'application/json': { schema, example } } };
}

const errorExamples = {
  BAD_REQUEST: [400, 'Некоректний запит', 'Unexpected end of JSON input'],
  VALIDATION_ERROR: [400, 'Помилка валідації', 'name must be longer than or equal to 3 characters'],
  INVALID_PROJECT_ID: [400, 'Некоректний ідентифікатор', 'Project id must be a positive integer'],
  PROJECT_NOT_FOUND: [404, 'Проєкт не знайдено', 'Project with id 10 was not found'],
  PROJECT_OWNER_NOT_FOUND: [404, 'Користувача не знайдено', 'User with id 10 was not found'],
  PROJECT_NAME_CONFLICT: [409, 'Конфлікт назви', 'A project with this name already exists'],
  INTERNAL_SERVER_ERROR: [500, 'Внутрішня помилка сервера', 'Internal server error'],
} as const;

type ErrorCode = keyof typeof errorExamples;

function errorResponses(path: string, codes: ErrorCode[]) {
  const responses: Record<string, {
    description: string;
    content: { 'application/json': { schema: { $ref: string }; examples: Record<string, { value: object }> } };
  }> = {};
  for (const code of codes) {
    const [statusCode, description, message] = errorExamples[code];
    const response = responses[statusCode] ??= {
      description: statusCode === 400 ? 'Некоректне тіло запиту або ідентифікатор' : description,
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' }, examples: {} } },
    };
    const exampleId = code === 'INVALID_PROJECT_ID' ? 'abc' : code === 'PROJECT_NOT_FOUND' ? '10' : '1';
    response.content['application/json'].examples[code] = {
      value: {
        statusCode,
        errorCode: code,
        message,
        path: path.replace('{id}', exampleId),
        timestamp: '2026-09-23T10:00:00.000Z',
        traceId: '550e8400-e29b-41d4-a716-446655440000',
      },
    };
  }
  return responses;
}

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('StudyFlow Projects API')
    .setVersion('1.0.0')
    .setDescription('CRUD навчальних проєктів. Маршрути Projects публічні. Схему Bearer зарезервовано для захищених маршрутів.')
    .addServer('/', 'Поточний сервер')
    .addTag('Projects', 'Операції з навчальними проєктами')
    .addSecurity('bearer', { type: 'http', scheme: 'bearer', description: 'Маршрути Projects доступні без токена.' })
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [CreateProjectDto, UpdateProjectDto, ProjectResponseDto, ProjectPageDto],
  });
  document.security = [];

  const schemas = document.components!.schemas!;
  Object.assign(schemas.CreateProjectDto, { additionalProperties: false });
  Object.assign(schemas.UpdateProjectDto, { additionalProperties: false, minProperties: 1 });
  Object.assign(schemas.ProjectResponseDto, { additionalProperties: false });
  Object.assign(schemas.ProjectPageDto, { additionalProperties: false });
  Object.assign(schemas.ProjectPageMetaDto, { additionalProperties: false });
  schemas.ApiError = {
    type: 'object',
    additionalProperties: false,
    required: ['statusCode', 'errorCode', 'message', 'path', 'timestamp', 'traceId'],
    properties: {
      statusCode: { type: 'integer', minimum: 400, maximum: 599 },
      errorCode: { type: 'string' },
      message: { type: 'string' },
      path: { type: 'string' },
      timestamp: { type: 'string', format: 'date-time' },
      traceId: { type: 'string', format: 'uuid' },
    },
  };

  const item = { $ref: getSchemaPath(ProjectResponseDto) };
  const listPath = '/api/projects';
  const itemPath = '/api/projects/{id}';
  const invalidBody = ['VALIDATION_ERROR', 'BAD_REQUEST'] as const;
  const invalidItem = ['INVALID_PROJECT_ID', 'PROJECT_NOT_FOUND'] as const;
  const { get: list, post: create } = document.paths[listPath];
  const { get: getOne, patch: update, delete: remove } = document.paths[itemPath];

  create!.requestBody = {
    required: true,
    ...json('Дані нового проєкту', { $ref: getSchemaPath(CreateProjectDto) }, createExample),
  };
  update!.requestBody = {
    required: true,
    ...json('Поля для оновлення', { $ref: getSchemaPath(UpdateProjectDto) }, { status: 'completed' }),
  };

  list!.responses = {
    200: json('Сторінка проєктів', { $ref: getSchemaPath(ProjectPageDto) }, {
      data: [projectExample], meta: { page: 1, size: 10, total: 1, totalPages: 1 },
    }),
    ...errorResponses(listPath, [...invalidBody, 'INTERNAL_SERVER_ERROR']),
  };
  create!.responses = {
    201: json('Проєкт створено', item, projectExample),
    ...errorResponses(listPath, [...invalidBody, 'PROJECT_OWNER_NOT_FOUND', 'PROJECT_NAME_CONFLICT', 'INTERNAL_SERVER_ERROR']),
  };
  getOne!.responses = {
    200: json('Дані проєкту', item, projectExample),
    ...errorResponses(itemPath, [...invalidItem, 'INTERNAL_SERVER_ERROR']),
  };
  update!.responses = {
    200: json('Проєкт оновлено', item, { ...projectExample, status: 'completed' }),
    ...errorResponses(itemPath, [...invalidBody, ...invalidItem, 'PROJECT_NAME_CONFLICT', 'INTERNAL_SERVER_ERROR']),
  };
  remove!.responses = {
    204: { description: 'Проєкт видалено. Тіло відповіді відсутнє.' },
    ...errorResponses(itemPath, [...invalidItem, 'INTERNAL_SERVER_ERROR']),
  };
  for (const operation of [getOne!, update!, remove!]) {
    operation.parameters = [{
      in: 'path', name: 'id', required: true, description: 'Ідентифікатор проєкту',
      schema: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
      example: 1,
    }];
  }
  return document;
}
