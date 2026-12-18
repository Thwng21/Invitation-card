import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

/**
 * One error body for the whole API: { statusCode, message, error }.
 * Maps database constraint errors to HTTP semantics and logs unexpected errors once.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      res.status(status).json(typeof body === 'string' ? { statusCode: status, message: body } : body);
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        res.status(HttpStatus.CONFLICT).json({ statusCode: 409, message: 'Dữ liệu đã tồn tại', error: 'Conflict' });
        return;
      }
      if (exception.code === 'P2025') {
        res.status(HttpStatus.NOT_FOUND).json({ statusCode: 404, message: 'Không tìm thấy', error: 'Not Found' });
        return;
      }
      if (exception.code === 'P2003') {
        res.status(HttpStatus.CONFLICT).json({ statusCode: 409, message: 'Dữ liệu đang được sử dụng', error: 'Conflict' });
        return;
      }
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(500).json({ statusCode: 500, message: 'Đã có lỗi xảy ra, vui lòng thử lại', error: 'Internal Server Error' });
  }
}
