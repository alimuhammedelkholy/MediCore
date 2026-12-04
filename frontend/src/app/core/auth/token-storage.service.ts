import { Injectable } from '@angular/core';
import { AuthResponse, CurrentUser } from '../models/auth.models';

const ACCESS_KEY = 'medicore.access';
const REFRESH_KEY = 'medicore.refresh';
const USER_KEY = 'medicore.user';

/**
 * Keeps the session in localStorage. Note: tokens in web storage are readable by any script on the
 * page, so the app must stay free of XSS. A hardened production setup can move the refresh token to
 * an HttpOnly cookie issued by the API.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorage {
  get accessToken(): string | null {
    return this.read(ACCESS_KEY);
  }

  get refreshToken(): string | null {
    return this.read(REFRESH_KEY);
  }

  get user(): CurrentUser | null {
    const raw = this.read(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as CurrentUser;
    } catch {
      return null;
    }
  }

  saveSession(response: AuthResponse): void {
    this.write(ACCESS_KEY, response.accessToken);
    this.write(REFRESH_KEY, response.refreshToken);
    this.saveUser(response.user);
  }

  saveUser(user: CurrentUser): void {
    this.write(USER_KEY, JSON.stringify(user));
  }

  clear(): void {
    for (const key of [ACCESS_KEY, REFRESH_KEY, USER_KEY]) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Storage can be unavailable (private mode); nothing to clear then.
      }
    }
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // The session then lasts only until reload.
    }
  }
}
