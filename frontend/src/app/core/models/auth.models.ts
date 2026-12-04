export interface LoginRequest {
  email: string;
  password: string;
}

export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc: string;
  user: CurrentUser;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

/** The API answers the same way whether or not the email exists; resetToken is only set in development. */
export interface ForgotPasswordResponse {
  message: string;
  resetToken: string | null;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
