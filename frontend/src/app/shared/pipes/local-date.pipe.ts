import { Pipe, PipeTransform, inject } from '@angular/core';
import { isDateOnly, parseDateOnly, parseUtc } from '../../core/utils/datetime';
import { LanguageService } from '../../core/services/language.service';

export type DateFormat = 'date' | 'time' | 'dateTime' | 'weekday' | 'dayMonth';

const OPTIONS: Record<DateFormat, Intl.DateTimeFormatOptions> = {
  date: { year: 'numeric', month: 'short', day: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit', hour12: true },
  dateTime: { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true },
  weekday: { weekday: 'short' },
  dayMonth: { day: 'numeric', month: 'short' },
};

/**
 * Formats API dates for the reader. Timestamps are UTC and are shown in the browser's time zone;
 * plain "yyyy-MM-dd" values (birthdays) are shown as the calendar day they are.
 */
@Pipe({ name: 'localDate', standalone: true, pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(value: string | Date | null | undefined, format: DateFormat = 'dateTime'): string {
    if (!value) {
      return '';
    }
    const date = typeof value === 'string' && isDateOnly(value) ? parseDateOnly(value) : parseUtc(value);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const locale = this.language.current() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
    return new Intl.DateTimeFormat(locale, OPTIONS[format]).format(date);
  }
}
