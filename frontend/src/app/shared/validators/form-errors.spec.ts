import { FormControl, Validators } from '@angular/forms';
import { controlError, notInFuture } from './form-errors';

describe('form error helpers', () => {
  it('stays quiet until the control is touched', () => {
    const control = new FormControl('', Validators.required);

    expect(controlError(control)).toBeNull();

    control.markAsTouched();
    expect(controlError(control)).toBe('validation.required');
  });

  it('reports too long input', () => {
    const control = new FormControl('abcdef', Validators.maxLength(3));
    control.markAsTouched();

    expect(controlError(control)).toBe('validation.tooLong');
  });

  it('rejects dates in the future', () => {
    expect(notInFuture(new FormControl('2999-01-01'))).toEqual({ futureDate: true });
    expect(notInFuture(new FormControl('1990-05-20'))).toBeNull();
    expect(notInFuture(new FormControl(''))).toBeNull();
  });
});
