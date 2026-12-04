import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthService } from '../../core/auth/auth.service';
import { Permissions } from '../../core/auth/permissions';
import { ApiError } from '../../core/models/api.models';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';
import { STATUS_TONES } from '../appointments/appointment-status';
import { AppointmentDto } from '../appointments/appointment.models';
import { AppointmentsApi } from '../appointments/appointments.api';
import { PatientFormComponent } from './patient-form.component';
import { PatientDto } from './patient.models';
import { PatientsApi } from './patients.api';

/** Everything the front desk needs about one patient, plus their appointment history. */
@Component({
  selector: 'app-patient-detail',
  standalone: true,
  imports: [
    RouterLink,
    TranslocoPipe,
    AvatarComponent,
    IconComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    LocalDatePipe,
    PatientFormComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './patient-detail.component.html',
})
export class PatientDetailComponent implements OnInit {
  private readonly patientsApi = inject(PatientsApi);
  private readonly appointmentsApi = inject(AppointmentsApi);
  private readonly auth = inject(AuthService);

  /** Bound from the :id route parameter. */
  readonly id = input.required<string>();

  protected readonly tones = STATUS_TONES;
  protected readonly patient = signal<PatientDto | null>(null);
  protected readonly appointments = signal<AppointmentDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);
  protected readonly formOpen = signal(false);

  protected readonly canManage = computed(() => this.auth.hasPermission(Permissions.patientsManage));
  protected readonly canBook = computed(() => this.auth.hasPermission(Permissions.appointmentsManage));
  protected readonly canSeeAppointments = computed(() => this.auth.hasPermission(Permissions.appointmentsView));

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.notFound.set(false);

    this.patientsApi.get(this.id()).subscribe({
      next: (patient) => {
        this.patient.set(patient);
        this.loading.set(false);
        this.loadAppointments(patient.id);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        if (error.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
      },
    });
  }

  protected onSaved(): void {
    this.formOpen.set(false);
    this.load();
  }

  private loadAppointments(patientId: string): void {
    if (!this.canSeeAppointments()) {
      return;
    }
    this.appointmentsApi
      .list(
        { page: 1, pageSize: 50, search: '', sortBy: 'startsAt', sortDescending: true },
        { status: null, doctorId: null, patientId, from: null, to: null },
      )
      .subscribe({
        next: (result) => this.appointments.set(result.items),
        error: () => this.appointments.set([]),
      });
  }
}
