import api from './api-client';

export interface Table {
  id: string;
  tenantId: string;
  number: string;
  capacity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  qrCode?: {
    id: string;
    code: string;
    expiresAt?: string | null;
    createdAt: string;
  } | null;
}

export interface CreateTableDto {
  number: string;
  capacity: number;
}

export interface UpdateTableDto {
  number?: string;
  capacity?: number;
  isActive?: boolean;
}

export const tablesApi = {
  getAll: async (): Promise<Table[]> => {
    return api.get<Table[]>('/tables');
  },

  getById: async (id: string): Promise<Table> => {
    return api.get<Table>(`/tables/${id}`);
  },

  create: async (data: CreateTableDto): Promise<Table> => {
    return api.post<Table>('/tables', data);
  },

  update: async (id: string, data: UpdateTableDto): Promise<Table> => {
    return api.patch<Table>(`/tables/${id}`, data);
  },

  delete: async (id: string): Promise<void> => {
    return api.delete<void>(`/tables/${id}`);
  },
};
