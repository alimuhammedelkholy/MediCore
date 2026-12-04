import { parseUtc, toDateInput, toTimeInput, toUtcIso } from './datetime';

describe('datetime helpers', () => {
  it('turns local date and time inputs into the matching UTC instant', () => {
    const iso = toUtcIso('2030-03-15', '09:45');

    expect(iso).toBe(new Date(2030, 2, 15, 9, 45).toISOString());
  });

  it('reads a timestamp without a zone as UTC', () => {
    expect(parseUtc('2030-03-15T10:00:00').toISOString()).toBe('2030-03-15T10:00:00.000Z');
  });

  it('keeps an explicit zone untouched', () => {
    expect(parseUtc('2030-03-15T10:00:00+02:00').toISOString()).toBe('2030-03-15T08:00:00.000Z');
  });

  it('round trips through the local date and time inputs', () => {
    const iso = toUtcIso('2030-12-01', '23:30');

    expect(toDateInput(iso)).toBe('2030-12-01');
    expect(toTimeInput(iso)).toBe('23:30');
  });
});
