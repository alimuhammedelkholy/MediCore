import { TranslocoService } from '@jsverse/transloco';
import { describeError } from './error-message';

/** Only the bit of TranslocoService that describeError uses. */
const fakeTransloco = (dictionary: Record<string, string>) =>
  ({ translate: (key: string) => dictionary[key] ?? key }) as unknown as TranslocoService;

describe('describeError', () => {
  it('prefers a translation for a known business-rule code', () => {
    const transloco = fakeTransloco({ 'errorCodes.AppointmentDoctorBusy': 'Doctor is busy' });

    const message = describeError({ status: 422, title: 'Business rule violated.', code: 'Appointment.DoctorBusy' }, transloco);

    expect(message).toBe('Doctor is busy');
  });

  it('falls back to the server detail when the code is unknown', () => {
    const message = describeError({ status: 409, title: 'Conflict.', detail: 'Code already used.' }, fakeTransloco({}));

    expect(message).toBe('Code already used.');
  });

  it('joins field errors from a validation response', () => {
    const message = describeError(
      { status: 400, title: 'Validation', errors: { Name: ['Name is required.'], Code: ['Code is too long.'] } },
      fakeTransloco({}),
    );

    expect(message).toBe('Name is required. Code is too long.');
  });
});
