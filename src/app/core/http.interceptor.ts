import { HttpInterceptorFn, HttpEvent, HttpRequest } from '@angular/common/http';
import { timeout, catchError } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

function requestId() {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

export const httpInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<unknown>> => {
  const rid = requestId();
  const augmented: HttpRequest<unknown> = req.clone({
    setHeaders: {
      'X-Request-ID': rid,
      'X-Correlation-Id': rid,
      Accept: 'application/json'
    }
  });

  return next(augmented).pipe(
    timeout(10000),
    catchError((err: any) => {
      const status = err?.status ?? 0;
      let msg = err?.error?.message ?? err?.statusText ?? 'Request failed';
      if (status === 0) msg = 'Network/TLS error or CORS blocked';
      if (status === 495 || status === 496) msg = 'Client certificate required or invalid';
      if (status === 403 && /cert/i.test(String(err?.error))) msg = 'Forbidden: missing/invalid client certificate';

      // keep status intact; attach a friendly message alongside
      (err as any).friendlyMessage = `${msg}${status ? ` (status=${status})` : ''}`;
      return throwError(() => err);
    })
  );
};
