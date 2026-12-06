import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const publicAuthRequest = isPublicAuthRequest(request.url);
  const accessToken = auth.getAccessToken();
  const authenticatedRequest =
    accessToken && !publicAuthRequest
      ? request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
      : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      if (error.status === 403) {
        if (router.url !== '/forbidden') {
          void router.navigateByUrl('/forbidden');
        }
        return throwError(() => error);
      }

      if (error.status !== 401 || publicAuthRequest || !auth.hasSession()) {
        return throwError(() => error);
      }

      const returnUrl = router.url;
      return auth.refreshTokens().pipe(
        catchError((refreshError: unknown) => {
          auth.clearSession();
          void router.navigate(['/login'], { queryParams: { returnUrl } });
          return throwError(() => refreshError);
        }),
        switchMap(() => {
          const refreshedToken = auth.getAccessToken();
          if (!refreshedToken) {
            auth.clearSession();
            void router.navigate(['/login'], { queryParams: { returnUrl } });
            return throwError(() => error);
          }
          return next(request.clone({ setHeaders: { Authorization: `Bearer ${refreshedToken}` } }));
        }),
      );
    }),
  );
};

function isPublicAuthRequest(url: string): boolean {
  const path = url.split('?')[0] ?? url;
  return ['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/auth/refresh'].some((endpoint) =>
    path.endsWith(endpoint),
  );
}
