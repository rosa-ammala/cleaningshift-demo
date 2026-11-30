import { Component, input, output } from '@angular/core';
import { visitTags } from '../../core/format';
import type { VisitView } from '../../core/models';

@Component({
  selector: 'app-unassigned-list',
  templateUrl: './unassigned-list.html',
  styleUrl: './unassigned-list.scss',
})
export class UnassignedList {
  readonly visits = input.required<VisitView[]>();
  readonly selectedId = input<number | null>(null);
  readonly visitSelected = output<VisitView>();

  protected readonly visitTags = visitTags;
}