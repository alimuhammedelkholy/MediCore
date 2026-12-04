import { IconName } from '../../shared/components/icon.component';
import { Permissions } from '../auth/permissions';

export type NavGroupId = 'overview' | 'clinic';

export interface NavItem {
  labelKey: string;
  route: string;
  icon: IconName;
  group: NavGroupId;
  /** Item is hidden unless the user holds this permission. */
  permission?: string;
}

export const NAV_GROUPS: { id: NavGroupId; labelKey: string }[] = [
  { id: 'overview', labelKey: 'nav.sectionOverview' },
  { id: 'clinic', labelKey: 'nav.sectionClinic' },
];

/** Add an entry here when a feature module ships (and its routes exist). */
export const NAV_ITEMS: NavItem[] = [
  { labelKey: 'nav.dashboard', route: '/dashboard', icon: 'dashboard', group: 'overview', permission: Permissions.dashboardView },
  { labelKey: 'nav.appointments', route: '/appointments', icon: 'calendar', group: 'clinic', permission: Permissions.appointmentsView },
  { labelKey: 'nav.patients', route: '/patients', icon: 'users', group: 'clinic', permission: Permissions.patientsView },
  { labelKey: 'nav.doctors', route: '/doctors', icon: 'stethoscope', group: 'clinic', permission: Permissions.doctorsView },
  { labelKey: 'nav.departments', route: '/departments', icon: 'building', group: 'clinic', permission: Permissions.departmentsView },
];
