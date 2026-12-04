import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Translation key for the first problem on a touched control, or null when it is fine. */
export function controlError(control: AbstractControl | null): string | null {
  if (!control || !control.touched || !control.errors) {
    return null;
  }
  if (control.hasError('required')) {
    return 'validation.required';
  }
  if (control.hasError('email')) {
    return 'validation.email';
  }
  if (control.hasError('minlength')) {
    return 'validation.minLength';
  }
  if (control.hasError('weakPassword')) {
    return 'validation.weakPassword';
  }
  if (control.hasError('maxlength')) {
    return 'validation.tooLong';
  }
  if (control.hasError('min')) {
    return 'validation.tooLow';
  }
  if (control.hasError('max')) {
    return 'validation.tooHigh';
  }
  if (control.hasError('pattern')) {
    return 'validation.pattern';
  }
  if (control.hasError('futureDate')) {
    return 'validation.futureDate';
  }
  return null;
}

/** Rejects a date (yyyy-MM-dd) that is later than today, e.g. a birth date. */
export function notInFuture(control: AbstractControl): { futureDate: true } | null {
  const value = control.value as string | null;
  if (!value) {
    return null;
  }
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayText = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  return value > todayText ? { futureDate: true } : null;
}

/** At least one lowercase letter, one uppercase letter and one digit (the API enforces the same rule). */
export function strongPassword(control: AbstractControl): ValidationErrors | null {
  const value = (control.value as string | null) ?? '';
  if (!value) {
    return null;
  }
  return /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) ? null : { weakPassword: true };
}

/** Group validator: the two named fields must hold the same text. */
export function fieldsMatch(first: string, second: string) {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(first)?.value as string | undefined;
    const b = group.get(second)?.value as string | undefined;
    return a === b ? null : { mismatch: true };
  };
}
