/** Value of the input or select that raised the event. */
export function valueOf(event: Event): string {
  return (event.target as HTMLInputElement | HTMLSelectElement).value;
}

/** Empty or whitespace-only text becomes null, which is what the API expects for optional fields. */
export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Maps the "all / true / false" values of a filter select to a nullable boolean. */
export function toBooleanFilter(value: string): boolean | null {
  if (value === 'true') {
    return true;
  }
  return value === 'false' ? false : null;
}
