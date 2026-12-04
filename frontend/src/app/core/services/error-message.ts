import { TranslocoService } from '@jsverse/transloco';
import { ApiError } from '../models/api.models';

/**
 * Turns an API error into one readable sentence.
 * Business-rule codes (422) are translated when we know them; otherwise the server's own text is shown.
 */
export function describeError(error: ApiError, transloco: TranslocoService): string {
  if (error.code) {
    const key = `errorCodes.${error.code.replace('.', '')}`;
    const translated = transloco.translate(key);
    if (translated !== key) {
      return translated;
    }
  }

  if (error.errors) {
    const messages = Object.values(error.errors).flat();
    if (messages.length > 0) {
      return messages.join(' ');
    }
  }

  return error.detail ?? error.title ?? transloco.translate('errors.server');
}
