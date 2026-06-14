import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Wraps every controller return value in the consistent envelope:
 *   { success: true, data, meta? }
 * Controllers may return { data, meta } to pass pagination through.
 */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const res = ctx.switchToHttp().getResponse();
    return next.handle().pipe(
      map((body) => {
        // Raw responses (e.g. CSV export) opt out of the JSON envelope.
        const contentType = String(res?.getHeader?.('content-type') || '');
        if (contentType.includes('csv') || contentType.includes('octet-stream')) {
          return body;
        }
        if (body && typeof body === 'object' && 'data' in body && 'meta' in body) {
          return { success: true, data: (body as any).data, meta: (body as any).meta };
        }
        return { success: true, data: body ?? null };
      }),
    );
  }
}
