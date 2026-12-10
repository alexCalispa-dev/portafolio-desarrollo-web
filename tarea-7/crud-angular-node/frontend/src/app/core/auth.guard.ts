import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthService } from './auth.service';

/** Protege las rutas: sin sesión redirige al login y recuerda a dónde quería ir. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth
    .checkSession()
    .pipe(map((ok) => (ok ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }))));
};

/** Si ya hay sesión, el login no se muestra: va directo a la aplicación. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.checkSession().pipe(map((ok) => (ok ? router.createUrlTree([auth.isAdmin() ? '/admin' : '/clientes']) : true)));
};

/** Limita el dashboard a la única cuenta administradora principal. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.checkSession().pipe(
    map((ok) =>
      ok
        ? auth.isAdmin()
          ? true
          : router.createUrlTree(['/clientes'])
        : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }),
    ),
  );
};
