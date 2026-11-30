import { TestBed } from '@angular/core/testing';
import type { SuggestionsResult, VisitView } from '../../core/models';
import { SuggestionsPanel } from './suggestions-panel';

const visit: VisitView = {
  id: 10,
  date: '2026-12-07',
  startTime: '08:00',
  endTime: '10:00',
  requiredSkills: [],
  rescheduledFrom: null,
  customer: { id: 1, name: 'Kaisa Lindholm', address: 'Testikatu 1', areaName: 'Kallio', pets: ['cat'] },
  cleaner: null,
  originalCleaner: { id: 1, name: 'Aino Laine' },
};

const withCandidates: SuggestionsResult = {
  visit,
  candidates: [
    {
      cleanerId: 4,
      cleanerName: 'Jussi Nieminen',
      score: 3,
      reasons: [
        { points: 3, text: 'Tuttu siivooja asiakkaalle (3 aiempaa käyntiä)' },
        { points: 0, text: 'Lähes täysi päivä (6 h / 7 h)' },
      ],
    },
    {
      cleanerId: 8,
      cleanerName: 'Hanna Lindqvist',
      score: 1,
      reasons: [{ points: 1, text: 'Kotialue viereisellä alueella (Kamppi)' }],
    },
  ],
  rejected: [{ cleanerId: 3, cleanerName: 'Leena Korhonen', reasons: ['Allergia asiakkaan lemmikille: kissa'] }],
};

describe('SuggestionsPanel', () => {
  function render(suggestions: SuggestionsResult) {
    const fixture = TestBed.createComponent(SuggestionsPanel);
    fixture.componentRef.setInput('suggestions', suggestions);
    fixture.detectChanges();
    return fixture;
  }

  it('lists candidates best first with their points', () => {
    const element = render(withCandidates).nativeElement as HTMLElement;

    const names = Array.from(element.querySelectorAll('.candidate__name')).map((e) => e.textContent?.trim());
    expect(names).toEqual(['Jussi Nieminen', 'Hanna Lindqvist']);
    expect(element.querySelector('.candidate')?.classList).toContain('candidate--best');

    const points = Array.from(element.querySelectorAll('.candidate--best .points')).map((e) => e.textContent?.trim());
    expect(points).toEqual(['+3', '0']);
  });

  it('emits the chosen candidate', () => {
    const fixture = render(withCandidates);
    let emitted: number | undefined;
    fixture.componentInstance.assign.subscribe((candidate) => (emitted = candidate.cleanerId));

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.candidate button');
    buttons[1].click();
    expect(emitted).toBe(8);
  });

  it('explains when nobody fits and opens the rejected list', () => {
    const element = render({ ...withCandidates, candidates: [] }).nativeElement as HTMLElement;

    expect(element.textContent).toContain('Sopivaa sijaista ei löytynyt');
    expect(element.querySelector<HTMLDetailsElement>('details.rejected')?.open).toBe(true);
    expect(element.querySelector('.rejected__reasons')?.textContent).toContain('Allergia asiakkaan lemmikille: kissa');
  });

  it('offers rescheduling when nobody fits', () => {
    const fixture = render({ ...withCandidates, candidates: [] });
    let emitted: number | undefined;
    fixture.componentInstance.reschedule.subscribe((v) => (emitted = v.id));

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.no-match button')?.click();
    expect(emitted).toBe(visit.id);
  });
});