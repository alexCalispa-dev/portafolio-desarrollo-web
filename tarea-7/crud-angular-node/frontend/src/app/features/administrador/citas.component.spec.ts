import { TestBed } from '@angular/core/testing';

import { CitasComponent } from './citas.component';

describe('CitasComponent', () => {
  it('muestra el título del módulo', async () => {
    await TestBed.configureTestingModule({ imports: [CitasComponent] }).compileComponents();
    const fixture = TestBed.createComponent(CitasComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Citas');
  });
});
