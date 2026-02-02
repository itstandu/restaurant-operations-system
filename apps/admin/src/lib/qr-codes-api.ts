import api from './api-client';

export interface QRCode {
  id: string;
  tenantId: string;
  tableId: string;
  code: string;
  expiresAt?: string | null;
  createdAt: string;
  table: {
    id: string;
    number: string;
    capacity: number;
  };
}

export interface GenerateQRCodeDto {
  expiresAt?: string;
}

export const qrCodesApi = {
  generate: async (
    tableId: string,
    data?: GenerateQRCodeDto,
  ): Promise<QRCode> => {
    return api.post<QRCode>(`/tables/${tableId}/qr-code`, data);
  },

  getByTable: async (tableId: string): Promise<QRCode> => {
    return api.get<QRCode>(`/tables/${tableId}/qr-code`);
  },

  regenerate: async (
    tableId: string,
    data?: GenerateQRCodeDto,
  ): Promise<QRCode> => {
    return api.post<QRCode>(`/tables/${tableId}/qr-code/regenerate`, data);
  },
};
