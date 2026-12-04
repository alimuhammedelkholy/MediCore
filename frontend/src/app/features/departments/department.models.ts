export interface DepartmentDto {
  id: string;
  name: string;
  code: string;
  description: string | null;
  capacity: number;
  isActive: boolean;
  doctorCount: number;
  createdAt: string;
}

export interface DepartmentLookup {
  id: string;
  name: string;
}

export interface CreateDepartmentRequest {
  name: string;
  code: string;
  capacity: number;
  description: string | null;
}

export interface UpdateDepartmentRequest {
  name: string;
  capacity: number;
  description: string | null;
  isActive: boolean;
}

export interface DepartmentFilters {
  isActive: boolean | null;
}
