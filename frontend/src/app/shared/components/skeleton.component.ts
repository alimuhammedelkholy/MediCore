import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Loading placeholder: <app-skeleton [lines]="3" /> */
@Component({
  selector: 'app-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="skeleton-group" aria-hidden="true">
      @for (line of rows(); track line) {
        <div class="skeleton"></div>
      }
    </div>
  `,
})
export class SkeletonComponent {
  readonly lines = input(3);
  protected readonly rows = computed(() => Array.from({ length: this.lines() }, (_, index) => index));
}
