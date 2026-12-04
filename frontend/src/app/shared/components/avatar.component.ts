import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}

@Component({
  selector: 'app-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="avatar" [class.avatar-lg]="large()" aria-hidden="true">{{ initials() }}</span>`,
})
export class AvatarComponent {
  readonly name = input.required<string>();
  readonly large = input(false);
  protected readonly initials = computed(() => initialsOf(this.name()));
}
