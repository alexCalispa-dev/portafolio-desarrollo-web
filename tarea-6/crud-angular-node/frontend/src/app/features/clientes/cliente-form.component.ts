import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { parseApiError } from '../../core/api-error';
import { NotificationService } from '../../core/notification.service';
import { ClientesStore } from './clientes.store';

type Campo = 'nombres' | 'apellidos' | 'cedula' | 'email' | 'telefono' | 'ciudad';

interface CampoInfo {
  name: Campo;
  label: string;
  type: string;
  required: boolean;
  autocomplete: string;
  inputmode?: string;
  maxlength: number;
}

@Component({
  selector: 'app-cliente-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './cliente-form.component.html',
})
export class ClienteFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly store = inject(ClientesStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  protected readonly listRoute =
    this.route.snapshot.data['adminPatients'] === true ? '/admin/pacientes' : '/clientes';

  /** Descripción de cada campo: así el HTML se genera con un solo @for */
  protected readonly campos: CampoInfo[] = [
    { name: 'nombres', label: 'Nombres', type: 'text', required: true, autocomplete: 'given-name', maxlength: 50 },
    { name: 'apellidos', label: 'Apellidos', type: 'text', required: true, autocomplete: 'family-name', maxlength: 50 },
    { name: 'cedula', label: 'Cédula', type: 'text', required: true, autocomplete: 'off', inputmode: 'numeric', maxlength: 10 },
    { name: 'email', label: 'Correo electrónico', type: 'email', required: true, autocomplete: 'email', maxlength: 100 },
    { name: 'telefono', label: 'Teléfono', type: 'tel', required: false, autocomplete: 'tel', inputmode: 'numeric', maxlength: 15 },
    { name: 'ciudad', label: 'Ciudad', type: 'text', required: false, autocomplete: 'address-level2', maxlength: 50 },
  ];

  // Validación reactiva: las mismas reglas que valida el servidor
  protected readonly form = this.fb.nonNullable.group({
    nombres: ['', [Validators.required, Validators.maxLength(50)]],
    apellidos: ['', [Validators.required, Validators.maxLength(50)]],
    cedula: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    telefono: ['', [Validators.pattern(/^\d{7,15}$/)]],
    ciudad: ['', [Validators.maxLength(50)]],
  });

  protected readonly clienteId = signal<number | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.clienteId.set(Number(id));
      this.cargar(Number(id));
    }
  }

  private cargar(id: number): void {
    this.loading.set(true);
    this.store.get(id).subscribe({
      next: (c) => {
        this.form.patchValue({
          nombres: c.nombres,
          apellidos: c.apellidos,
          cedula: c.cedula,
          email: c.email,
          telefono: c.telefono ?? '',
          ciudad: c.ciudad ?? '',
        });
        this.loading.set(false);
      },
      error: (e) => {
        const err = parseApiError(e);
        if (err.status !== 401) {
          this.notifications.show('danger', err.status === 404 ? 'El paciente no existe.' : err.message);
          this.router.navigate([this.listRoute]);
        }
      },
    });
  }

  /** Mensaje de error de un campo (o null si está bien o aún no lo tocó). */
  protected errorOf(campo: Campo): string | null {
    const control = this.form.controls[campo];
    if (!(control.touched || control.dirty) || !control.errors) return null;

    const errors = control.errors;
    const label = this.campos.find((c) => c.name === campo)!.label;

    if (errors['server']) return errors['server'];
    if (errors['required']) return `${label} es obligatorio`;
    if (errors['maxlength']) return `${label} no puede tener más de ${errors['maxlength'].requiredLength} caracteres`;
    if (errors['email']) return 'Ingrese un correo válido (ej: nombre@dominio.com)';
    if (errors['pattern']) {
      return campo === 'cedula' ? 'La cédula debe tener exactamente 10 dígitos' : 'El teléfono debe tener entre 8 y 10 dígitos';
    }
    return 'Valor inválido';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.saving()) return;

    this.saving.set(true);
    this.formError.set(null);

    const datos = this.form.getRawValue();
    const id = this.clienteId();
    const peticion = id ? this.store.update(id, datos) : this.store.create(datos);

    peticion.subscribe({
      next: () => {
        this.notifications.show('success', id ? 'Paciente actualizado correctamente.' : 'Paciente creado correctamente.');
        this.router.navigate([this.listRoute]);
      },
      error: (e) => {
        this.saving.set(false);
        const err = parseApiError(e);
        if (err.status === 401) return;   // el interceptor redirige al login

        // Errores por campo que devuelve el servidor (400 / 409)
        let mostrados = 0;
        for (const [campo, mensaje] of Object.entries(err.fields)) {
          const control = this.form.get(campo);
          if (control) {
            control.setErrors({ server: mensaje });
            control.markAsTouched();
            mostrados++;
          }
        }
        this.formError.set(mostrados > 0 ? 'Revise los campos marcados en rojo.' : err.message);
      },
    });
  }
}
