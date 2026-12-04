import { Routes } from '@angular/router';

export const APPOINTMENT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./appointment-list.component').then((m) => m.AppointmentListComponent),
  },
];
