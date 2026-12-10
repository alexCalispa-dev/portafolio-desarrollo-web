import { Routes } from '@angular/router';

import { adminGuard, authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Iniciar sesión',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'clientes',
    canActivate: [authGuard], // rutas protegidas: requieren sesión
    children: [
      {
        path: '',
        title: 'Clientes',
        loadComponent: () =>
          import('./features/clientes/clientes-list.component').then(
            (m) => m.ClientesListComponent,
          ),
      },
      {
        path: 'nuevo',
        title: 'Nuevo cliente',
        loadComponent: () =>
          import('./features/clientes/cliente-form.component').then((m) => m.ClienteFormComponent),
      },
      {
        path: ':id/editar',
        title: 'Editar cliente',
        loadComponent: () =>
          import('./features/clientes/cliente-form.component').then((m) => m.ClienteFormComponent),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/administrador/dashboard.component').then((m) => m.DashboardComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'pacientes' },
      {
        path: 'pacientes',
        title: 'Pacientes',
        loadComponent: () =>
          import('./features/administrador/pacientes.component').then((m) => m.PacientesComponent),
      },
      {
        path: 'pacientes/nuevo',
        title: 'Nuevo paciente',
        data: { adminPatients: true },
        loadComponent: () =>
          import('./features/clientes/cliente-form.component').then((m) => m.ClienteFormComponent),
      },
      {
        path: 'pacientes/:id/editar',
        title: 'Editar paciente',
        data: { adminPatients: true },
        loadComponent: () =>
          import('./features/clientes/cliente-form.component').then((m) => m.ClienteFormComponent),
      },
      {
        path: 'citas',
        title: 'Citas',
        loadComponent: () =>
          import('./features/administrador/citas.component').then((m) => m.CitasComponent),
      },
      {
        path: 'facturacion',
        title: 'Facturación',
        loadComponent: () =>
          import('./features/administrador/facturacion.component').then(
            (m) => m.FacturacionComponent,
          ),
      },
      { path: 'reportes', pathMatch: 'full', redirectTo: 'facturacion' },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: 'clientes' },
  { path: '**', redirectTo: 'clientes' },
];
