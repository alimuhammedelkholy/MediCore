import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthService } from '../../core/auth/auth.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent, IconName } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';
import { parseDateOnly } from '../../core/utils/datetime';
import { STATUS_TONES } from '../appointments/appointment-status';
import { APPOINTMENT_STATUSES } from '../appointments/appointment.models';
import { DashboardApi } from './dashboard.api';
import { DashboardDto } from './dashboard.models';

interface StatCard {
  labelKey: string;
  value: number;
  icon: IconName;
  route: string;
  tone: 'blue' | 'teal' | 'violet' | 'amber' | 'green';
}

interface DayBar {
  date: Date;
  count: number;
  /** Height in percent of the tallest bar, never below a visible sliver for non-zero days. */
  height: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, TranslocoPipe, IconComponent, SkeletonComponent, StatusBadgeComponent, AvatarComponent, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(DashboardApi);
  protected readonly auth = inject(AuthService);

  protected readonly tones = STATUS_TONES;
  protected readonly data = signal<DashboardDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  /** Morning, afternoon or evening, from the browser clock. */
  protected readonly greetingKey = (() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      return 'dashboard.goodMorning';
    }
    return hour < 18 ? 'dashboard.goodAfternoon' : 'dashboard.goodEvening';
  })();

  protected readonly cards = computed<StatCard[]>(() => {
    const d = this.data();
    if (!d) {
      return [];
    }
    return [
      { labelKey: 'dashboard.todaysAppointments', value: d.todaysAppointments, icon: 'calendar', route: '/appointments', tone: 'blue' },
      { labelKey: 'dashboard.upcoming', value: d.upcomingAppointments, icon: 'clock', route: '/appointments', tone: 'amber' },
      { labelKey: 'dashboard.patients', value: d.totalPatients, icon: 'users', route: '/patients', tone: 'teal' },
      { labelKey: 'dashboard.doctors', value: d.totalDoctors, icon: 'stethoscope', route: '/doctors', tone: 'violet' },
      { labelKey: 'dashboard.departments', value: d.totalDepartments, icon: 'building', route: '/departments', tone: 'green' },
    ];
  });

  /** Statuses in a fixed order so the stacked bar and legend do not jump around. */
  protected readonly statusBreakdown = computed(() => {
    const counts = new Map((this.data()?.appointmentsByStatus ?? []).map((s) => [s.status, s.count] as const));
    const rows = APPOINTMENT_STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }));
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    return { rows, total };
  });

  protected readonly days = computed<DayBar[]>(() => {
    const items = this.data()?.appointmentsNext7Days ?? [];
    const max = Math.max(1, ...items.map((d) => d.count));
    return items.map((d) => ({
      date: parseDateOnly(d.date),
      count: d.count,
      height: d.count === 0 ? 4 : Math.max(12, Math.round((d.count / max) * 100)),
    }));
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.get().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
