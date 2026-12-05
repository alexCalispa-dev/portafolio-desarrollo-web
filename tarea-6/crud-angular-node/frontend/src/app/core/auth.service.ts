import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';

import { API_URL } from './api.config';
import { User } from './models';

/**
 * Estado de autenticación centralizado.
 * El navegador NO guarda ningún token: la sesión vive en una cookie HttpOnly que
 * JavaScript no puede leer. Aquí solo se recuerda quién es el usuario (para la interfaz).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _user = signal<User | null>(null);
  readonly user = this._user.asReadonly();
  readonly isAdmin = computed(() => this._user()?.esAdminPrincipal === true);

  /** Pide el token CSRF: el servidor responde dejando la cookie XSRF-TOKEN. */
  prepare(): Observable<void> {
    return this.http.get(`${API_URL}/auth/csrf`).pipe(map(() => undefined));
  }

  login(email: string, password: string): Observable<User> {
    return this.http.post<{ user: User }>(`${API_URL}/auth/login`, { email, password }).pipe(
      map((res) => res.user),
      tap((user) => this._user.set(user)),
    );
  }

  /** Cierra la sesión en el servidor (borra cookies) y limpia el estado local. */
  logout(): Observable<void> {
    return this.http.post(`${API_URL}/auth/logout`, {}).pipe(
      map(() => undefined),
      finalize(() => this.clearLocal()),
    );
  }

  /** ¿Hay una sesión válida? Consulta al servidor solo si aún no se sabe. */
  checkSession(): Observable<boolean> {
    if (this._user()) {
      return of(true);
    }
    return this.http.get<{ user: User }>(`${API_URL}/auth/me`).pipe(
      tap((res) => this._user.set(res.user)),
      map(() => true),
      catchError(() => of(false)),
    );
  }

  clearLocal(): void {
    this._user.set(null);
  }
}
