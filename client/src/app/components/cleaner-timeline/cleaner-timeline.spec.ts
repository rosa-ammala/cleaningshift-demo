import { TestBed } from '@angular/core/testing';
import type { DayView } from '../../core/models';
import { CleanerTimeline } from './cleaner-timeline';

const day: DayView = {
  date: '2026-12-07',
  unassigned: [],
  cleaners: [
    {
      id: 1,
      name: 'Aino Laine',
      homeArea: 'Kallio',
      workStart: '08:00',
      workEnd: '16:00',
      skills: ['windows'],
      allergies: [],
      absence: null,
      visits: [
        {
          id: 10,
          date: '2026-12-07',
          startTime: '08:00',
          endTime: '10:00',
          requiredSkills: [],
          rescheduledFrom: null,
          customer: { id: 1, name: 'Kaisa Lindholm', address: 'Testikatu 1', areaName: 'Kallio', pets: ['cat'] },
          cleaner: { id: 1, name: 'Aino Laine' },
          originalCleaner: null,
        },
      ],
    },
    {
      id: 2,
      name: 'Mikko Salo',
      homeArea: 'Töölö',
      workStart: '08:00',
      workEnd: '16:00',
      skills: [],
      allergies: ['dog'],
      absence: { reason: 'Sairaus', startDate: '2026-12-07', endDate: '2026-12-07' },
      visits: [],
    },
  ],
};

describe('CleanerTimeline', () => {
  function render() {
    const fixture = TestBed.createComponent(CleanerTimeline);
    fixture.componentRef.setInput('day', day);
    fixture.detectChanges();
    return fixture;
  }

  function cleanerRows(element: HTMLElement): HTMLElement[] {
    return Array.from(element.querySelectorAll<HTMLElement>('.row:not(.row--header)'));
  }

  it('renders a row per cleaner and positions visits on the timeline', () => {
    const element = render().nativeElement as HTMLElement;
    expect(cleanerRows(element)).toHaveLength(2);

    const visit = element.querySelector<HTMLElement>('.visit');
    expect(visit?.textContent).toContain('Kaisa Lindholm');
    expect(visit?.style.left).toBe('0%');
    expect(visit?.style.width).toBe('25%');
  });

  it('shows the absence instead of the mark-absent button', () => {
    const mikko = cleanerRows(render().nativeElement)[1];
    expect(mikko.textContent).toContain('Poissa: Sairaus');
    expect(mikko.querySelector('button')).toBeNull();
  });

  it('emits the cleaner when "mark absent" is clicked', () => {
    const fixture = render();
    let emitted: string | undefined;
    fixture.componentInstance.markAbsent.subscribe((cleaner) => (emitted = cleaner.name));

    cleanerRows(fixture.nativeElement)[0].querySelector('button')?.click();
    expect(emitted).toBe('Aino Laine');
  });
});