import type { ApiErrorBody } from "./types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  static from(status: number, body: unknown): ApiError {
    const b = (body ?? {}) as Partial<ApiErrorBody>;
    const list = Array.isArray(b.message) ? b.message : b.message ? [b.message] : [];
    const msg = list[0] ?? (status >= 500 ? "Máy chủ đang bận, vui lòng thử lại" : "Yêu cầu không hợp lệ");
    return new ApiError(status, msg, list);
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.details.length > 1 ? e.details.join(" · ") : e.message;
  if (e instanceof TypeError) return "Không kết nối được máy chủ. Kiểm tra mạng và thử lại.";
  return "Đã có lỗi xảy ra, vui lòng thử lại";
}
