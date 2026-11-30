import { Component, ElementRef, effect, input, output, signal, untracked, viewChild } from '@angular/core';

export interface CustomerNotification {
  title: string;
  text: string;
}

/* Shows a draft message to the customer. Nothing is sent in the demo. */
@Component({
  selector: 'app-notification-dialog',
  templateUrl: './notification-dialog.html',
  styleUrl: './notification-dialog.scss',
})
export class NotificationDialog {
  /* The dialog is open while this is set. */
  readonly notification = input<CustomerNotification | null>(null);
  readonly closed = output<void>();

  protected readonly copied = signal(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      const notification = this.notification();
      if (notification && !element.open) {
        untracked(() => this.copied.set(false));
        element.showModal();
      } else if (!notification && element.open) {
        element.close();
      }
    });
  }

  protected async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }
}