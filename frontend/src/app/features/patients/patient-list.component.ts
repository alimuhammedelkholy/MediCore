import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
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
import { PatientFormComponent } from './patient-form.component';
import { Gender, GENDERS, PatientDto, PatientFilters } from './patient.models';
import { PatientsApi } from './patients.api';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [
    RouterLink,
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
    PatientFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './patient-list.component.html',
})
export class PatientListComponent {
  private readonly api = inject(PatientsApi);
  private readonly auth = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly genders = GENDERS;
  protected readonly list = new PagedList<PatientDto, PatientFilters>(
    (request, filters) => this.api.list(request, filters),
    { gender: null, isActive: null },
    { sortBy: 'created', sortDescending: true },
  );

  protected readonly canManage = computed(() => this.auth.hasPermission(Permissions.patientsManage));
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<PatientDto | null>(null);

  protected onGenderChange(event: Event): void {
    const value = valueOf(event);
    this.list.setFilters({ gender: value === 'all' ? null : (value as Gender) });
  }

  protected onStatusChange(event: Event): void {
    this.list.setFilters({ isActive: toBooleanFilter(valueOf(event)) });
  }

  protected openForm(patient: PatientDto | null): void {
    this.editing.set(patient);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    this.formOpen.set(false);
    this.list.load();
  }

  protected async remove(patient: PatientDto): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.transloco.translate('patients.deleteTitle'),
      message: this.transloco.translate('patients.deleteMessage', { name: patient.fullName }),
      confirmText: this.transloco.translate('common.delete'),
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.api.remove(patient.id).subscribe({
      next: () => {
        this.toast.success(this.transloco.translate('patients.deleted'));
        this.list.load();
      },
      error: (error: ApiError) => this.toast.error(describeError(error, this.transloco)),
    });
  }
}
