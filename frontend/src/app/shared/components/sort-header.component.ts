import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent, IconName } from './icon.component';

/** Clickable column title: <th [attr.aria-sort]="list.ariaSort('name')"><app-sort-header column="name" ...>Name</app-sort-header></th> */
@Component({
  selector: 'app-sort-header',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="sort-button" [class.sorted]="active()" (click)="sort.emit(column())">
      <ng-content />
      <app-icon [name]="icon()" />
    </button>
  `,
})
export class SortHeaderComponent {
  readonly column = input.required<string>();
  readonly sortBy = input<string | null>(null);
  readonly descending = input(false);
  readonly sort = output<string>();

  protected readonly active = computed(() => this.sortBy() === this.column());
  protected readonly icon = computed<IconName>(() => {
    if (!this.active()) {
      return 'sort';
    }
    return this.descending() ? 'arrowDown' : 'arrowUp';
  });
}
