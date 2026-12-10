import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { parseApiError } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected readonly submitting = signal(false);
  protected readonly serverError = signal<string | null>(null);
  /** Segundos restantes de bloqueo (demasiados intentos) */
  protected readonly lockSeconds = signal(0);
  protected readonly sessionNotice = signal<string | null>(null);

  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.stopTimer());

    // Mensaje cuando el usuario llega aquí porque su sesión expiró
    const reason = this.route.snapshot.queryParamMap.get('reason');
    if (reason === 'expired') {
      this.sessionNotice.set('Su sesión expiró por inactividad. Inicie sesión nuevamente.');
    } else if (reason === 'unauthorized') {
      this.sessionNotice.set('Debe iniciar sesión para continuar.');
    }

    // Obtiene el token CSRF antes de enviar el formulario
    this.auth.prepare().subscribe({
      error: (e) => this.serverError.set(parseApiError(e).message),
    });
  }

  protected get locked(): boolean {
    return this.lockSeconds() > 0;
  }

  /** "14:59" */
  protected get lockText(): string {
    const s = this.lockSeconds();
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  protected emailError(): string | null {
    const c = this.form.controls.email;
    if (!c.touched || !c.errors) return null;
    return c.errors['required'] ? 'El correo es obligatorio' : 'Ingrese un correo válido (ej: nombre@dominio.com)';
  }

  protected passwordError(): string | null {
    const c = this.form.controls.password;
    return c.touched && c.errors ? 'La contraseña es obligatoria' : null;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.submitting() || this.locked) {
      return;
    }

    this.submitting.set(true);
    this.serverError.set(null);
    this.sessionNotice.set(null);

    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: (user) => {
        this.notifications.show('success', `Bienvenido, ${user.nombre}.`);
        this.router.navigateByUrl(this.safeReturnUrl());
      },
      error: (e) => {
        this.submitting.set(false);
        const err = parseApiError(e);

        if (err.status === 429 && err.retryAfter) {
          this.startLock(err.retryAfter);
        } else if (err.status === 400) {
          this.serverError.set(Object.values(err.fields).join(' ') || err.message);
        } else {
          this.serverError.set(err.message);   // 401, 0 (sin conexión), 500...
        }
        this.form.controls.password.reset('');
      },
    });
  }

  /** Solo se acepta una ruta interna (evita redirecciones a otros sitios). */
  private safeReturnUrl(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url && url.startsWith('/') && !url.startsWith('//') ? url : this.auth.isAdmin() ? '/admin' : '/clientes';
  }

  private startLock(seconds: number): void {
    this.stopTimer();
    this.lockSeconds.set(seconds);
    this.serverError.set(null);
    this.timer = setInterval(() => {
      this.lockSeconds.update((s) => Math.max(0, s - 1));
      if (this.lockSeconds() === 0) this.stopTimer();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
