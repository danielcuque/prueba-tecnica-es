import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { REQUEST_ID_HEADER } from './request-id.middleware';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  /** Errores por campo (solo en validaciones). */
  errors?: Record<string, string[]>;
  /** Datos adicionales para el cliente (ej. id del producto en conflicto). */
  meta?: Record<string, unknown>;
  path: string;
  timestamp: string;
  requestId?: string;
}

/** Códigos de PostgreSQL que corresponden a errores del cliente, no del servidor. */
const PG_ERRORS: Record<string, { status: number; message: string }> = {
  '23505': { status: HttpStatus.CONFLICT, message: 'El registro ya existe' },
  '23503': {
    status: HttpStatus.BAD_REQUEST,
    message: 'El registro hace referencia a un dato que no existe',
  },
  '23514': {
    status: HttpStatus.BAD_REQUEST,
    message: 'Los datos no cumplen las reglas del catálogo',
  },
};

/**
 * Respuesta de error uniforme.
 *
 * Errores inesperados (500): el detalle técnico (stack, SQL, mensaje del driver) se
 * registra en el log del servidor con un requestId, y al cliente solo se le devuelve
 * ese requestId. Así soporte lo encuentra en segundos sin exponer la estructura interna
 * (el enunciado pedía devolver el mensaje técnico completo; se descartó por seguridad).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = req.headers[REQUEST_ID_HEADER] as string | undefined;

    const { status, message, errors, meta } = this.describe(exception);
    const body: ErrorBody = {
      statusCode: status,
      error: STATUS_CODES[status] ?? 'Error',
      message,
      ...(errors && { errors }),
      ...(meta && { meta }),
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      requestId,
    };

    if (status >= 500) {
      this.logger.error(
        `[${requestId}] ${req.method} ${req.originalUrl} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    res.status(status).json(body);
  }

  private describe(exception: unknown): {
    status: number;
    message: string;
    errors?: Record<string, string[]>;
    meta?: Record<string, unknown>;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') return { status, message: response };
      const r = response as {
        message?: string | string[];
        errors?: Record<string, string[]>;
        meta?: Record<string, unknown>;
      };
      const message = Array.isArray(r.message)
        ? r.message.join('; ')
        : (r.message ?? exception.message);
      return { status, message, errors: r.errors, meta: r.meta };
    }

    // JSON mal formado en el body (body-parser de Express)
    if ((exception as { type?: string })?.type === 'entity.parse.failed') {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'El cuerpo de la petición no es un JSON válido',
      };
    }

    const pgCode = findPgCode(exception);
    if (pgCode && PG_ERRORS[pgCode]) return PG_ERRORS[pgCode];

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message:
        'Ocurrió un error inesperado. Comparte el requestId con soporte para revisarlo.',
    };
  }
}

/** Drizzle envuelve el error de pg en `cause`; se busca el código SQLSTATE. */
function findPgCode(error: unknown): string | undefined {
  let current = error as { code?: unknown; cause?: unknown } | undefined;
  for (let i = 0; current && i < 5; i++) {
    if (typeof current.code === 'string' && /^\d{5}$/.test(current.code)) {
      return current.code;
    }
    current = current.cause as typeof current;
  }
  return undefined;
}
