'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Printer, QrCode, RefreshCw } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import * as React from 'react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui';
import { qrCodesApi } from '@/lib/qr-codes-api';
import { tablesApi } from '@/lib/tables-api';

export default function QRCodePage() {
  const params = useParams();
  const router = useRouter();
  const tableId = params.id as string;
  const queryClient = useQueryClient();

  const { data: table, isLoading: tableLoading } = useQuery({
    queryKey: ['tables', tableId],
    queryFn: () => tablesApi.getById(tableId),
  });

  const { data: qrCode, isLoading: qrLoading } = useQuery({
    queryKey: ['qr-codes', tableId],
    queryFn: () => qrCodesApi.getByTable(tableId),
    enabled: !!tableId,
    retry: false,
  });

  const generateMutation = useMutation({
    mutationFn: () => qrCodesApi.generate(tableId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['qr-codes', tableId] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: () => qrCodesApi.regenerate(tableId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['qr-codes', tableId] });
    },
  });

  const handleDownload = () => {
    if (!qrCode) return;

    // Create QR code image URL (using a QR code service)
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
      `${window.location.origin}/qr/${qrCode.code}`,
    )}`;

    // Download the image
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `qr-code-table-${table?.number || tableId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    if (!qrCode) return;
    window.print();
  };

  if (tableLoading || qrLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!table) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-muted-foreground">Không tìm thấy bàn</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">QR Code - Bàn {table.number}</h1>
          <p className="text-muted-foreground">
            Quản lý QR code cho bàn {table.number}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>
          Quay lại
        </Button>
      </div>

      {!qrCode ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <QrCode className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">Chưa có QR Code</p>
            <p className="text-muted-foreground">
              Tạo QR code để khách hàng có thể quét và đặt món
            </p>
            <Button
              className="mt-4"
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
            >
              {generateMutation.isPending ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <QrCode className="mr-2 h-4 w-4" />
                  Tạo QR Code
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>QR Code Preview</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4">
              <div className="flex items-center justify-center rounded-lg border bg-white p-4">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
                    `${window.location.origin}/qr/${qrCode.code}`,
                  )}`}
                  alt={`QR Code for Table ${table.number}`}
                  className="h-64 w-64"
                />
              </div>
              <div className="w-full space-y-2 text-center">
                <p className="text-sm font-medium">Bàn: {table.number}</p>
                <p className="text-xs text-muted-foreground">
                  Code: {qrCode.code}
                </p>
                {qrCode.expiresAt && (
                  <p className="text-xs text-muted-foreground">
                    Hết hạn:{' '}
                    {new Date(qrCode.expiresAt).toLocaleString('vi-VN')}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thao tác</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  URL để quét QR code:
                </p>
                <div className="rounded-md border bg-muted p-2">
                  <code className="text-xs break-all">
                    {`${window.location.origin}/qr/${qrCode.code}`}
                  </code>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  onClick={handleDownload}
                  variant="outline"
                  className="w-full"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Tải xuống PNG
                </Button>
                <Button
                  onClick={handlePrint}
                  variant="outline"
                  className="w-full"
                >
                  <Printer className="mr-2 h-4 w-4" />
                  In QR Code
                </Button>
                <Button
                  onClick={() => regenerateMutation.mutate()}
                  variant="outline"
                  className="w-full"
                  disabled={regenerateMutation.isPending}
                >
                  {regenerateMutation.isPending ? (
                    <>
                      <Spinner size="sm" className="mr-2" />
                      Đang tạo lại...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Tạo lại QR Code
                    </>
                  )}
                </Button>
              </div>

              <div className="rounded-md bg-yellow-50 p-3 dark:bg-yellow-900/20">
                <p className="text-xs text-yellow-800 dark:text-yellow-200">
                  <strong>Lưu ý:</strong> Khi tạo lại QR code, QR code cũ sẽ
                  không còn hoạt động. Hãy đảm bảo bạn đã in QR code mới trước
                  khi tạo lại.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
