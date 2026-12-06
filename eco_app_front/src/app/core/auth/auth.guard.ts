import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { DEMO_MODE_ENABLED } from '../demo/demo-mode.token';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(DEMO_MODE_ENABLED)) {
    return true;
  }

  const auth = inject(AuthService);
  const router = inject(Router);

  return auth
    .ensureAuthenticated()
    .pipe(
      map((authenticated) =>
        authenticated
          ? true
          : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }),
      ),
    );
};
