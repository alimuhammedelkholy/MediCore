import { Routes } from '@angular/router';
import { Permissions } from './core/auth/permissions';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { permissionGuard } from './core/guards/permission.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    // No guest guard: the link in the e-mail must work even if someone is still signed in on this browser.
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'account',
        loadComponent: () => import('./features/account/account.component').then((m) => m.AccountComponent),
      },
      {
        path: 'dashboard',
        canActivate: [permissionGuard],
        data: { permission: Permissions.dashboardView },
        loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'patients',
        canActivate: [permissionGuard],
        data: { permission: Permissions.patientsView },
        loadChildren: () => import('./features/patients/patients.routes').then((m) => m.PATIENT_ROUTES),
      },
      {
        path: 'appointments',
        canActivate: [permissionGuard],
        data: { permission: Permissions.appointmentsView },
        loadChildren: () => import('./features/appointments/appointments.routes').then((m) => m.APPOINTMENT_ROUTES),
      },
      {
        path: 'doctors',
        canActivate: [permissionGuard],
        data: { permission: Permissions.doctorsView },
        loadChildren: () => import('./features/doctors/doctors.routes').then((m) => m.DOCTOR_ROUTES),
      },
      {
        path: 'departments',
        canActivate: [permissionGuard],
        data: { permission: Permissions.departmentsView },
        loadChildren: () => import('./features/departments/departments.routes').then((m) => m.DEPARTMENT_ROUTES),
      },
    ],
  },
  {
    path: 'forbidden',
    data: { kind: 'forbidden' },
    loadComponent: () => import('./features/errors/error-page.component').then((m) => m.ErrorPageComponent),
  },
  {
    path: '**',
    data: { kind: 'notFound' },
    loadComponent: () => import('./features/errors/error-page.component').then((m) => m.ErrorPageComponent),
  },
];
