import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable, catchError, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Permissions } from '../../core/auth/permissions';
import { ApiError } from '../../core/models/api.models';
import { describeError } from '../../core/services/error-message';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { valueOf } from '../../core/utils/dom';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SearchBoxComponent } from '../../shared/components/search-box.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { SortHeaderComponent } from '../../shared/components/sort-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PagedList } from '../../shared/list/paged-list';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';
import { DoctorLookup } from '../doctors/doctor.models';
import { DoctorsApi } from '../doctors/doctors.api';
import { AppointmentFormComponent } from './appointment-form.component';
import { STATUS_TONES, canConfirm, canFinish, isOpen } from './appointment-status';
import { APPOINTMENT_STATUSES, AppointmentDto, AppointmentFilters, AppointmentStatus } from './appointment.models';
import { AppointmentsApi } from './appointments.api';
import { CancelAppointmentDialogComponent } from './cancel-appointment-dialog.component';

type QuickAction = 'confirm' | 'complete';

@Component({
  selector: 'app-appointment-list',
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
    LocalDatePipe,
    AppointmentFormComponent,
    CancelAppointmentDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appointment-list.component.html',
})
export class AppointmentListComponent implements OnInit {
  private readonly api = inject(AppointmentsApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirmService = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Set from `/appointments?book=<patientId>` by the "Book appointment" button on a patient's page. */
  readonly book = input<string>();

  protected readonly statuses = APPOINTMENT_STATUSES;
  protected readonly tones = STATUS_TONES;
  protected readonly isOpen = isOpen;
  protected readonly canConfirm = canConfirm;
  protected readonly canFinish = canFinish;

  protected readonly list = new PagedList<AppointmentDto, AppointmentFilters>(
    (request, filters) => this.api.list(request, filters),
    { status: null, doctorId: null, patientId: null, from: null, to: null },
    { sortBy: 'startsAt', sortDescending: true },
  );

  protected readonly doctors = toSignal(
    inject(DoctorsApi)
      .lookup()
      .pipe(catchError(() => of<DoctorLookup[]>([]))),
    { initialValue: [] as DoctorLookup[] },
  );

  protected readonly canManage = computed(() => this.auth.hasPermission(Permissions.appointmentsManage));
  protected readonly canViewPatients = computed(() => this.auth.hasPermission(Permissions.patientsView));
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<AppointmentDto | null>(null);
  protected readonly presetPatientId = signal<string | null>(null);
  protected readonly cancelTarget = signal<AppointmentDto | null>(null);

  ngOnInit(): void {
    const patientId = this.book();
    if (patientId && this.canManage()) {
      this.openForm(null, patientId);
    }
    if (patientId) {
      // Drop the query param so a refresh does not reopen the form.
      void this.router.navigate([], { queryParams: { book: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  protected onStatusChange(event: Event): void {
    const value = valueOf(event);
    this.list.setFilters({ status: value === 'all' ? null : (value as AppointmentStatus) });
  }

  protected onDoctorChange(event: Event): void {
    const value = valueOf(event);
    this.list.setFilters({ doctorId: value === 'all' ? null : value });
  }

  protected onFromChange(event: Event): void {
    this.list.setFilters({ from: valueOf(event) || null });
  }

  protected onToChange(event: Event): void {
    this.list.setFilters({ to: valueOf(event) || null });
  }

  protected openForm(appointment: AppointmentDto | null, patientId: string | null = null): void {
    this.editing.set(appointment);
    this.presetPatientId.set(patientId);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    this.formOpen.set(false);
    this.list.load();
  }

  protected run(appointment: AppointmentDto, action: QuickAction): void {
    const call$: Observable<AppointmentDto> =
      action === 'confirm' ? this.api.confirm(appointment.id) : this.api.complete(appointment.id);
    this.apply(call$, `appointments.done.${action}`);
  }

  protected async markNoShow(appointment: AppointmentDto): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: this.transloco.translate('appointments.noShowTitle'),
      message: this.transloco.translate('appointments.noShowMessage', { patient: appointment.patientName }),
      confirmText: this.transloco.translate('appointments.noShow'),
      danger: true,
    });
    if (confirmed) {
      this.apply(this.api.markNoShow(appointment.id), 'appointments.done.noShow');
    }
  }

  protected cancel(appointment: AppointmentDto, reason: string): void {
    this.cancelTarget.set(null);
    this.apply(this.api.cancel(appointment.id, reason), 'appointments.done.cancel');
  }

  private apply(call$: Observable<AppointmentDto>, successKey: string): void {
    call$.subscribe({
      next: () => {
        this.toast.success(this.transloco.translate(successKey));
        this.list.load();
      },
      error: (error: ApiError) => {
        this.toast.error(describeError(error, this.transloco));
        // The record may have changed under us (another user, another tab); show the current state.
        this.list.load();
      },
    });
  }
}
