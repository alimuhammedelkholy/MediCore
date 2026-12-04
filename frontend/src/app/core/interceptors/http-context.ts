import { HttpContextToken } from '@angular/common/http';

/** Set on a request when the caller shows its own error UI and does not want a global toast. */
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);
