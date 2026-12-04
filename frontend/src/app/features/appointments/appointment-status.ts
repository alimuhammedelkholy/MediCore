import { BadgeTone } from '../../shared/components/status-badge.component';
import { AppointmentStatus } from './appointment.models';

export const STATUS_TONES: Record<AppointmentStatus, BadgeTone> = {
  Scheduled: 'info',
  Confirmed: 'accent',
  Completed: 'success',
  Cancelled: 'neutral',
  NoShow: 'warning',
};

/** Only these can still be edited, confirmed, completed or cancelled. */
export function isOpen(status: AppointmentStatus): boolean {
  return status === 'Scheduled' || status === 'Confirmed';
}

export function canConfirm(status: AppointmentStatus): boolean {
  return status === 'Scheduled';
}

export function canFinish(status: AppointmentStatus): boolean {
  return status === 'Confirmed';
}
