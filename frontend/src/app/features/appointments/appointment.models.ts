export const APPOINTMENT_STATUSES = ['Scheduled', 'Confirmed', 'Completed', 'Cancelled', 'NoShow'] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const DURATION_OPTIONS = [15, 20, 30, 45, 60, 90];

export interface AppointmentDto {
  id: string;
  patientId: string;
  patientName: string;
  patientFileNumber: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  departmentName: string;
  /** UTC */
  startsAt: string;
  /** UTC */
  endsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  reason: string;
  notes: string | null;
  cancellationReason: string | null;
}

export interface SaveAppointmentRequest {
  patientId: string;
  doctorId: string;
  /** ISO 8601, UTC */
  startsAt: string;
  durationMinutes: number;
  reason: string;
  notes: string | null;
}

export interface AppointmentFilters {
  status: AppointmentStatus | null;
  doctorId: string | null;
  patientId: string | null;
  /** yyyy-MM-dd */
  from: string | null;
  /** yyyy-MM-dd, inclusive */
  to: string | null;
}
