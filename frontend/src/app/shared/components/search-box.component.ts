import { ChangeDetectionStrategy, Component, OnDestroy, input, output } from '@angular/core';
import { valueOf } from '../../core/utils/dom';
import { IconComponent } from './icon.component';

/** Search field that waits for a short pause in typing before telling the parent. */
@Component({
  selector: 'app-search-box',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="search-box">
      <app-icon name="search" />
      <input type="search" class="input" [placeholder]="placeholder()" [attr.aria-label]="placeholder()"
             (input)="onInput($event)" />
    </div>
  `,
})
export class SearchBoxComponent implements OnDestroy {
  readonly placeholder = input.required<string>();
  readonly delayMs = input(300);
  readonly searchChange = output<string>();

  private timer: ReturnType<typeof setTimeout> | undefined;

  protected onInput(event: Event): void {
    const term = valueOf(event);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.searchChange.emit(term), this.delayMs());
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }
}
