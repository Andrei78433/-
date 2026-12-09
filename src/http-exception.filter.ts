import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<IncomingMessage & { originalUrl?: string }>();
    const response = http.getResponse<ServerResponse>();
    const traceId = randomUUID();
    const statusCode = exception instanceof HttpException ? exception.getStatus() : 500;
    const payload = exception instanceof HttpException ? exception.getResponse() : undefined;
    const body = typeof payload === 'object'
      ? payload as { errorCode?: string; message?: string | string[] }
      : undefined;
    const fallbackCode = HttpStatus[statusCode] ?? `HTTP_${statusCode}`;
    const detail = body?.message ?? payload;
    const message = statusCode >= 500
      ? 'Internal server error'
      : typeof detail === 'string'
        ? detail
        : Array.isArray(detail) ? detail.join('. ') : fallbackCode;

    if (statusCode >= 500) {
      this.logger.error(`Request failed (traceId: ${traceId})`, exception instanceof Error ? exception.stack : undefined);
    }
    if (response.headersSent) return;

    response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({
      statusCode,
      errorCode: statusCode >= 500 ? fallbackCode : (body?.errorCode ?? fallbackCode),
      message,
      path: (request.originalUrl ?? request.url ?? '/').split('?')[0],
      timestamp: new Date().toISOString(),
      traceId,
    }));
  }
}
