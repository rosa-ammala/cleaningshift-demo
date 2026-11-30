import { TestBed } from '@angular/core/testing';
import { DemoGuide } from './demo-guide';

describe('DemoGuide', () => {
  beforeEach(() => localStorage.clear());

  function render() {
    const fixture = TestBed.createComponent(DemoGuide);
    fixture.detectChanges();
    return fixture;
  }

  it('is open by default and shows the steps', () => {
    const element = render().nativeElement as HTMLElement;
    expect(element.querySelectorAll('.guide__steps li')).toHaveLength(4);
  });

  it('remembers when the guide is hidden', () => {
    const fixture = render();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.guide__toggle')?.click();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.guide__steps')).toBeNull();
    expect(localStorage.getItem('demo-guide-open')).toBe('false');

    // A new instance (e.g. after a page reload) starts hidden
    const reloaded = render().nativeElement as HTMLElement;
    expect(reloaded.querySelector('.guide__steps')).toBeNull();
  });

  it('asks the parent to reset the demo', () => {
    const fixture = render();
    let requested = false;
    fixture.componentInstance.resetRequested.subscribe(() => (requested = true));

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn')?.click();
    expect(requested).toBe(true);
  });
});