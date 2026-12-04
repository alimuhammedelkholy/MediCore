export interface DoctorDto {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  specialty: string;
  licenseNumber: string;
  departmentId: string;
  departmentName: string;
  consultationFee: number;
  bio: string | null;
  isActive: boolean;
}

export interface DoctorLookup {
  id: string;
  name: string;
  specialty: string;
}

export interface SaveDoctorRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialty: string;
  licenseNumber: string;
  departmentId: string;
  consultationFee: number;
  bio: string | null;
}

export interface UpdateDoctorRequest extends SaveDoctorRequest {
  isActive: boolean;
}

export interface DoctorFilters {
  departmentId: string | null;
  isActive: boolean | null;
}
