import { APPOINTMENT_STATUSES } from './appointment.models';
import { STATUS_TONES, canConfirm, canFinish, isOpen } from './appointment-status';

describe('appointment status rules', () => {
  it('lets only scheduled and confirmed appointments change', () => {
    expect(APPOINTMENT_STATUSES.filter(isOpen)).toEqual(['Scheduled', 'Confirmed']);
  });

  it('confirms scheduled appointments and finishes confirmed ones', () => {
    expect(canConfirm('Scheduled')).toBe(true);
    expect(canConfirm('Confirmed')).toBe(false);
    expect(canFinish('Confirmed')).toBe(true);
    expect(canFinish('Scheduled')).toBe(false);
  });

  it('has a badge colour for every status', () => {
    for (const status of APPOINTMENT_STATUSES) {
      expect(STATUS_TONES[status]).toBeDefined();
    }
  });
});
