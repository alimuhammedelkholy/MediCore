import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';
import { AuthService } from '../auth/auth.service';
import { ConfirmService } from '../services/confirm.service';
import { LanguageService } from '../services/language.service';
import { ThemeService } from '../services/theme.service';
import { NAV_GROUPS, NAV_ITEMS } from './nav-items';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslocoPipe, IconComponent, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
})
export class ShellComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly language = inject(LanguageService);
  protected readonly theme = inject(ThemeService);
  private readonly confirmService = inject(ConfirmService);
  private readonly transloco = inject(TranslocoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sidebarOpen = signal(false);
  protected readonly navGroups = computed(() => {
    const visible = NAV_ITEMS.filter((item) => !item.permission || this.auth.hasPermission(item.permission));
    return NAV_GROUPS.map((group) => ({
      labelKey: group.labelKey,
      items: visible.filter((item) => item.group === group.id),
    })).filter((group) => group.items.length > 0);
  });

  ngOnInit(): void {
    // Refresh roles and permissions; failures are already surfaced by the error interceptor.
    this.auth
      .loadProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  protected async logout(): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.transloco.translate('layout.logoutTitle'),
      message: this.transloco.translate('layout.logoutMessage'),
      confirmText: this.transloco.translate('common.logout'),
      danger: true,
    });
    if (confirmed) {
      this.auth.logout();
    }
  }
}
