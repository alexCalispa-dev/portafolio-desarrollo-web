import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpXsrfTokenExtractor,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

/** Marca las peticiones que ya se reintentaron (evita reintentos infinitos). */
const YA_REINTENTADA = new HttpContextToken<boolean>(() => false);

/**
 * Interceptor único de la API:
 *  1. Envía siempre las cookies (withCredentials).
 *     (La cabecera X-XSRF-TOKEN la agrega Angular solo en POST/PUT/DELETE.)
 *  2. 403 CSRF_INVALID -> pide un token nuevo y reintenta UNA vez.
 *  3. 401 -> limpia la sesión local y manda al login (expirada o no autenticado).
 */
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const xsrf = inject(HttpXsrfTokenExtractor);

  const request = req.clone({ withCredentials: true });

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const code: string | undefined = error.error?.error?.code;

      if (error.status === 403 && code === 'CSRF_INVALID' && !req.context.get(YA_REINTENTADA)) {
        return auth.prepare().pipe(
          switchMap(() => {
            const token = xsrf.getToken();
            return next(
              request.clone({
                context: request.context.set(YA_REINTENTADA, true),
                setHeaders: token ? { 'X-XSRF-TOKEN': token } : {},
              }),
            );
          }),
        );
      }

      // Las rutas /auth/* manejan su propio 401 (login incorrecto, guard, etc.)
      if (error.status === 401 && !req.url.includes('/auth/')) {
        auth.clearLocal();
        if (!router.url.startsWith('/login')) {
          router.navigate(['/login'], {
            queryParams: {
              reason: code === 'SESSION_EXPIRED' ? 'expired' : 'unauthorized',
              returnUrl: router.url,
            },
          });
        }
      }

      return throwError(() => error);
    }),
  );
};
