import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { API_URL } from '../config/app-config';
import {
  AuthResponse,
  ChangePasswordRequest,
  CurrentUser,
  ForgotPasswordResponse,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from '../models/auth.models';
import { TokenStorage } from './token-storage.service';

/**
 * Backend contract expected by this service (implemented in backend Phase 3):
 *   POST /auth/login    { email, password }  -> AuthResponse
 *   POST /auth/refresh  { refreshToken }     -> AuthResponse (refresh token rotates)
 *   POST /auth/logout   { refreshToken }     -> 204
 *   GET  /auth/me                            -> CurrentUser (fresh roles and permissions)
 *   POST /auth/register { fullName, email, password }       -> AuthResponse (201, signed in)
 *   POST /auth/forgot-password { email }                    -> { message, resetToken? }
 *   POST /auth/reset-password { email, token, newPassword } -> 204
 *   POST /auth/change-password { currentPassword, newPassword } -> 204 (needs sign-in)
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(TokenStorage);

  private readonly baseUrl = `${API_URL}/auth`;
  private readonly userState = signal<CurrentUser | null>(this.storage.user);
  private refreshInFlight$: Observable<string> | null = null;

  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.userState() !== null);

  accessToken(): string | null {
    return this.storage.accessToken;
  }

  hasRefreshToken(): boolean {
    return this.storage.refreshToken !== null;
  }

  login(request: LoginRequest): Observable<CurrentUser> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, request).pipe(
      tap((response) => this.applySession(response)),
      map((response) => response.user),
    );
  }

  /** Creates an account and signs it in. */
  register(request: RegisterRequest): Observable<CurrentUser> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/register`, request).pipe(
      tap((response) => this.applySession(response)),
      map((response) => response.user),
    );
  }

  forgotPassword(email: string): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(`${this.baseUrl}/forgot-password`, { email });
  }

  resetPassword(request: ResetPasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/reset-password`, request);
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/change-password`, request);
  }

  /** Reloads roles and permissions so changes made by an admin apply without a new login. */
  loadProfile(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(`${this.baseUrl}/me`).pipe(
      tap((user) => {
        this.storage.saveUser(user);
        this.userState.set(user);
      }),
    );
  }

  /** Several parallel 401s share one refresh call, because refresh tokens rotate on every use. */
  refreshAccessToken(): Observable<string> {
    if (!this.refreshInFlight$) {
      const refreshToken = this.storage.refreshToken;
      this.refreshInFlight$ = this.http.post<AuthResponse>(`${this.baseUrl}/refresh`, { refreshToken }).pipe(
        tap((response) => this.applySession(response)),
        map((response) => response.accessToken),
        finalize(() => (this.refreshInFlight$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.refreshInFlight$;
  }

  logout(callServer = true): void {
    const refreshToken = this.storage.refreshToken;
    if (callServer && refreshToken) {
      this.http.post(`${this.baseUrl}/logout`, { refreshToken }).subscribe({ error: () => undefined });
    }
    this.storage.clear();
    this.userState.set(null);
    void this.router.navigate(['/login']);
  }

  hasPermission(permission: string): boolean {
    return this.userState()?.permissions.includes(permission) ?? false;
  }

  /** True when no permission is required, or when the user holds at least one of them. */
  hasAnyPermission(required: string | string[]): boolean {
    const list = Array.isArray(required) ? required : [required];
    return list.length === 0 || list.some((permission) => this.hasPermission(permission));
  }

  hasRole(role: string): boolean {
    return this.userState()?.roles.includes(role) ?? false;
  }

  private applySession(response: AuthResponse): void {
    this.storage.saveSession(response);
    this.userState.set(response.user);
  }
}
