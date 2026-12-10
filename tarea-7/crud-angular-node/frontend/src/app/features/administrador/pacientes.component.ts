import { Component } from '@angular/core';

import { ClientesListComponent } from '../clientes/clientes-list.component';

@Component({
  selector: 'app-pacientes',
  imports: [ClientesListComponent],
  templateUrl: './pacientes.component.html',
  styleUrl: './pacientes.component.css',
})
export class PacientesComponent {}
