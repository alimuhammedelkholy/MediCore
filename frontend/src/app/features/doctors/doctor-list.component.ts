import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Permissions } from '../../core/auth/permissions';
import { ApiError } from '../../core/models/api.models';
import { ConfirmService } from '../../core/services/confirm.service';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { toBooleanFilter, valueOf } from '../../core/utils/dom';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SearchBoxComponent } from '../../shared/components/search-box.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { SortHeaderComponent } from '../../shared/components/sort-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PagedList } from '../../shared/list/paged-list';
import { MoneyPipe } from '../../shared/pipes/money.pipe';
import { DepartmentLookup } from '../departments/department.models';
import { DepartmentsApi } from '../departments/departments.api';
import { DoctorFormComponent } from './doctor-form.component';
import { DoctorDto, DoctorFilters } from './doctor.models';
import { DoctorsApi } from './doctors.api';

@Component({
  selector: 'app-doctor-list',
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
    AvatarComponent,
    MoneyPipe,
    DoctorFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doctor-list.component.html',
})
export class DoctorListComponent {
  private readonly api = inject(DoctorsApi);
  private readonly auth = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly list = new PagedList<DoctorDto, DoctorFilters>(
    (request, filters) => this.api.list(request, filters),
    { departmentId: null, isActive: null },
    { sortBy: 'name' },
  );

  protected readonly departments = toSignal(
    inject(DepartmentsApi)
      .lookup()
      .pipe(catchError(() => of<DepartmentLookup[]>([]))),
    { initialValue: [] as DepartmentLookup[] },
  );

  protected readonly canManage = computed(() => this.auth.hasPermission(Permissions.doctorsManage));
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<DoctorDto | null>(null);

  protected onDepartmentChange(event: Event): void {
    const value = valueOf(event);
    this.list.setFilters({ departmentId: value === 'all' ? null : value });
  }

  protected onStatusChange(event: Event): void {
    this.list.setFilters({ isActive: toBooleanFilter(valueOf(event)) });
  }

  protected openForm(doctor: DoctorDto | null): void {
    this.editing.set(doctor);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    this.formOpen.set(false);
    this.list.load();
  }

  protected async remove(doctor: DoctorDto): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.transloco.translate('doctors.deleteTitle'),
      message: this.transloco.translate('doctors.deleteMessage', { name: doctor.fullName }),
      confirmText: this.transloco.translate('common.delete'),
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.api.remove(doctor.id).subscribe({
      next: () => {
        this.toast.success(this.transloco.translate('doctors.deleted'));
        this.list.load();
      },
      error: (error: ApiError) => this.toast.error(describeError(error, this.transloco)),
    });
  }
}
