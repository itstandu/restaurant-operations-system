'use client';

export function AccessDenied() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">
          Không có quyền truy cập
        </h1>
        <p className="mt-2 text-muted-foreground">
          Bạn không có quyền truy cập trang này.
        </p>
      </div>
    </div>
  );
}
