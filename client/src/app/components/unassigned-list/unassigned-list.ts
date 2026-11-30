import { Component, input } from '@angular/core';
import { visitTags } from '../../core/format';
import type { VisitView } from '../../core/models';

@Component({
  selector: 'app-unassigned-list',
  templateUrl: './unassigned-list.html',
  styleUrl: './unassigned-list.scss',
})
export class UnassignedList {
  readonly visits = input.required<VisitView[]>();
  protected readonly visitTags = visitTags;
}