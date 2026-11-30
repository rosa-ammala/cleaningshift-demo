import { Component, input, output, signal } from '@angular/core';

const STORAGE_KEY = 'demo-guide-open';

/* Open by default. If storage is unavailable, the guide simply stays open. */
function readOpenState(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

/* Short instructions for someone trying the demo for the first time, plus the reset button. */
@Component({
  selector: 'app-demo-guide',
  templateUrl: './demo-guide.html',
  styleUrl: './demo-guide.scss',
})
export class DemoGuide {
  readonly resetting = input(false);
  readonly resetRequested = output<void>();

  protected readonly open = signal(readOpenState());

  protected toggle(): void {
    const open = !this.open();
    this.open.set(open);
    try {
      localStorage.setItem(STORAGE_KEY, String(open));
    } catch {
      // Storage unavailable: the choice is just not remembered.
    }
  }
}