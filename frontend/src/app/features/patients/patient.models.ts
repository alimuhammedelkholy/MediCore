export type Gender = 'Male' | 'Female';

export const GENDERS: Gender[] = ['Male', 'Female'];
export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export type BloodType = (typeof BLOOD_TYPES)[number];

export interface PatientDto {
  id: string;
  fileNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  /** yyyy-MM-dd */
  dateOfBirth: string;
  age: number;
  gender: Gender;
  phone: string;
  email: string | null;
  address: string | null;
  nationalId: string | null;
  bloodType: BloodType | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  allergies: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PatientLookup {
  id: string;
  fileNumber: string;
  name: string;
}

export interface SavePatientRequest {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  email: string | null;
  address: string | null;
  nationalId: string | null;
  bloodType: BloodType | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  allergies: string | null;
  notes: string | null;
}

export interface UpdatePatientRequest extends SavePatientRequest {
  isActive: boolean;
}

export interface PatientFilters {
  gender: Gender | null;
  isActive: boolean | null;
}
