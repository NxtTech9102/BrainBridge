import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { ProblemDetails } from '@skillswap/contracts';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let title = 'Internal Server Error';
    let detail: string | undefined = undefined;
    let type = 'https://tools.ietf.org/html/rfc7807';
    let invalidParams: ProblemDetails['invalidParams'] = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        detail = res;
      } else if (typeof res === 'object' && res !== null) {
        const errorObj = res as Record<string, unknown>;
        title = (errorObj.error as string) || exception.name || title;
        detail = (errorObj.message as string) || detail;

        if (Array.isArray(errorObj.message)) {
          invalidParams = errorObj.message.map((msg: string) => ({
            name: 'validation',
            reason: msg,
          }));
          detail = 'One or more validation constraints were violated.';
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled Exception on ${request.method} ${request.url}: ${exception.message}`, exception.stack);
      if (process.env.NODE_ENV !== 'production') {
        detail = exception.message;
      } else {
        detail = 'An unexpected server error occurred. Please contact institutional support.';
      }
    }

    const problem: ProblemDetails = {
      type,
      title,
      status,
      detail,
      instance: request.url,
      ...(invalidParams ? { invalidParams } : {}),
    };

    response
      .status(status)
      .contentType('application/problem+json')
      .json(problem);
  }
}
