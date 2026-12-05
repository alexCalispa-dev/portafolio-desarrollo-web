import { TestBed } from '@angular/core/testing';

import { ReportesComponent } from './reportes.component';

describe('ReportesComponent', () => {
  it('muestra el título del módulo', async () => {
    await TestBed.configureTestingModule({ imports: [ReportesComponent] }).compileComponents();
    const fixture = TestBed.createComponent(ReportesComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Reportes');
  });
});
