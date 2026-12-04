import { AppointmentDto, AppointmentStatus } from '../appointments/appointment.models';

export interface StatusCount {
  status: AppointmentStatus;
  count: number;
}

export interface DayCount {
  /** yyyy-MM-dd (a full timestamp is tolerated) */
  date: string;
  count: number;
}

export interface RecentPatient {
  id: string;
  fileNumber: string;
  fullName: string;
  createdAt: string;
}

export interface DashboardDto {
  totalPatients: number;
  totalDoctors: number;
  totalDepartments: number;
  todaysAppointments: number;
  upcomingAppointments: number;
  appointmentsByStatus: StatusCount[];
  appointmentsNext7Days: DayCount[];
  todaysSchedule: AppointmentDto[];
  recentPatients: RecentPatient[];
}
