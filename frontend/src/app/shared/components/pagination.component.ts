import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from './icon.component';

export interface PageRange {
  from: number;
  to: number;
  totalPages: number;
}

export function pageRange(page: number, pageSize: number, totalCount: number): PageRange {
  if (totalCount === 0) {
    return { from: 0, to: 0, totalPages: 1 };
  }
  return {
    from: (page - 1) * pageSize + 1,
    to: Math.min(page * pageSize, totalCount),
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
  };
}

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [TranslocoPipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalCount() > 0) {
      <nav class="pagination" [attr.aria-label]="'common.pagination' | transloco">
        <span class="muted">
          {{ 'common.showing' | transloco: { from: range().from, to: range().to, total: totalCount() } }}
        </span>
        <div class="pagination-buttons">
          <button type="button" class="btn btn-secondary btn-sm btn-icon" [disabled]="page() <= 1"
                  (click)="pageChange.emit(page() - 1)" [attr.aria-label]="'common.previous' | transloco">
            <app-icon name="chevronLeft" />
          </button>
          <span class="page-indicator">
            {{ 'common.pageOf' | transloco: { page: page(), pages: range().totalPages } }}
          </span>
          <button type="button" class="btn btn-secondary btn-sm btn-icon" [disabled]="page() >= range().totalPages"
                  (click)="pageChange.emit(page() + 1)" [attr.aria-label]="'common.next' | transloco">
            <app-icon name="chevronRight" />
          </button>
        </div>
      </nav>
    }
  `,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalCount = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly range = computed(() => pageRange(this.page(), this.pageSize(), this.totalCount()));
}
