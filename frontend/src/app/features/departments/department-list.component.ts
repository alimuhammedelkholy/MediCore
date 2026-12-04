import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../core/auth/auth.service';
import { Permissions } from '../../core/auth/permissions';
import { ApiError } from '../../core/models/api.models';
import { ConfirmService } from '../../core/services/confirm.service';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { toBooleanFilter, valueOf } from '../../core/utils/dom';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SearchBoxComponent } from '../../shared/components/search-box.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { SortHeaderComponent } from '../../shared/components/sort-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PagedList } from '../../shared/list/paged-list';
import { DepartmentFormComponent } from './department-form.component';
import { DepartmentDto, DepartmentFilters } from './department.models';
import { DepartmentsApi } from './departments.api';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [
    TranslocoPipe,
    PageHeaderComponent,
    SearchBoxComponent,
    SortHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    IconComponent,
    DepartmentFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './department-list.component.html',
})
export class DepartmentListComponent {
  private readonly api = inject(DepartmentsApi);
  private readonly auth = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly list = new PagedList<DepartmentDto, DepartmentFilters>(
    (request, filters) => this.api.list(request, filters),
    { isActive: null },
    { sortBy: 'name' },
  );

  protected readonly canManage = computed(() => this.auth.hasPermission(Permissions.departmentsManage));
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<DepartmentDto | null>(null);

  protected onStatusChange(event: Event): void {
    this.list.setFilters({ isActive: toBooleanFilter(valueOf(event)) });
  }

  protected openForm(department: DepartmentDto | null): void {
    this.editing.set(department);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    this.formOpen.set(false);
    this.list.load();
  }

  protected async remove(department: DepartmentDto): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.transloco.translate('departments.deleteTitle'),
      message: this.transloco.translate('departments.deleteMessage', { name: department.name }),
      confirmText: this.transloco.translate('common.delete'),
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.api.remove(department.id).subscribe({
      next: () => {
        this.toast.success(this.transloco.translate('departments.deleted'));
        this.list.load();
      },
      error: (error: ApiError) => this.toast.error(describeError(error, this.transloco)),
    });
  }
}
