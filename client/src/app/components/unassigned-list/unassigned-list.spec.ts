import { TestBed } from '@angular/core/testing';
import type { VisitView } from '../../core/models';
import { UnassignedList } from './unassigned-list';

const visit: VisitView = {
  id: 11,
  date: '2026-12-07',
  startTime: '10:30',
  endTime: '13:00',
  requiredSkills: ['windows'],
  rescheduledFrom: null,
  customer: { id: 2, name: 'Olli Rantanen', address: 'Testikatu 2', areaName: 'Kamppi', pets: ['dog'] },
  cleaner: null,
  originalCleaner: { id: 1, name: 'Aino Laine' },
};

describe('UnassignedList', () => {
  it('shows pets and skills, marks the selected visit and emits a click', () => {
    const fixture = TestBed.createComponent(UnassignedList);
    fixture.componentRef.setInput('visits', [visit]);
    fixture.componentRef.setInput('selectedId', visit.id);
    fixture.detectChanges();

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.item');
    expect(button?.textContent).toContain('koira');
    expect(button?.textContent).toContain('vaatii: ikkunanpesu');
    expect(button?.classList).toContain('item--selected');

    let emitted: number | undefined;
    fixture.componentInstance.visitSelected.subscribe((v) => (emitted = v.id));
    button?.click();
    expect(emitted).toBe(visit.id);
  });
});