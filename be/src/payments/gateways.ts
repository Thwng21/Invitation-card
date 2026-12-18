import { createHmac, timingSafeEqual } from 'node:crypto';

/* ───────────────────────── VNPay (API v2.1.0) ───────────────────────── */

/**
 * VNPay signs the query string of all vnp_* params sorted by key, values
 * URL-encoded with spaces as "+", using HMAC-SHA512 and the merchant hash secret.
 */
export function vnpaySignData(params: Record<string, string>): string {
  return Object.keys(params)
    .filter((k) => k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType' && params[k] !== '' && params[k] != null)
    .sort()
    .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');
}

export function vnpaySign(params: Record<string, string>, secret: string): string {
  return createHmac('sha512', secret).update(Buffer.from(vnpaySignData(params), 'utf-8')).digest('hex');
}

export function vnpayVerify(params: Record<string, string>, secret: string): boolean {
  const given = params['vnp_SecureHash'];
  if (!given) return false;
  return safeEqualHex(vnpaySign(params, secret), given);
}

/** VNPay wants yyyyMMddHHmmss in GMT+7. */
export function vnpayDate(d: Date): string {
  const t = new Date(d.getTime() + 7 * 3600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}${p(t.getUTCHours())}${p(t.getUTCMinutes())}${p(t.getUTCSeconds())}`;
}

export function vnpayPaymentUrl(o: { baseUrl: string; tmnCode: string; secret: string; amount: number; reference: string; orderInfo: string; returnUrl: string; ipAddr: string; now?: Date }): string {
  const now = o.now ?? new Date();
  const params: Record<string, string> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: o.tmnCode,
    vnp_Amount: String(o.amount * 100), // VNPay amounts are ×100
    vnp_CurrCode: 'VND',
    vnp_TxnRef: o.reference,
    vnp_OrderInfo: o.orderInfo.replace(/[^\p{L}\p{N} .,:-]/gu, '').slice(0, 255),
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: o.returnUrl,
    vnp_IpAddr: o.ipAddr.replace(/^::ffff:/, '') || '127.0.0.1',
    vnp_CreateDate: vnpayDate(now),
    vnp_ExpireDate: vnpayDate(new Date(now.getTime() + 15 * 60_000)),
  };
  const query = vnpaySignData(params);
  return `${o.baseUrl}?${query}&vnp_SecureHash=${vnpaySign(params, o.secret)}`;
}

/* ───────────────────────── MoMo (v2 captureWallet) ───────────────────────── */

const MOMO_CREATE_FIELDS = ['accessKey', 'amount', 'extraData', 'ipnUrl', 'orderId', 'orderInfo', 'partnerCode', 'redirectUrl', 'requestId', 'requestType'] as const;
const MOMO_IPN_FIELDS = ['accessKey', 'amount', 'extraData', 'message', 'orderId', 'orderInfo', 'orderType', 'partnerCode', 'payType', 'requestId', 'responseTime', 'resultCode', 'transId'] as const;

function momoRaw(fields: readonly string[], values: Record<string, unknown>): string {
  return fields.map((k) => `${k}=${values[k] ?? ''}`).join('&');
}

export function momoSign(raw: string, secret: string): string {
  return createHmac('sha256', secret).update(raw).digest('hex');
}

export function momoCreateRequest(o: { partnerCode: string; accessKey: string; secret: string; amount: number; orderId: string; orderInfo: string; redirectUrl: string; ipnUrl: string; requestId: string }) {
  const body = {
    partnerCode: o.partnerCode,
    accessKey: o.accessKey,
    requestId: o.requestId,
    amount: String(o.amount),
    orderId: o.orderId,
    orderInfo: o.orderInfo.slice(0, 255),
    redirectUrl: o.redirectUrl,
    ipnUrl: o.ipnUrl,
    extraData: '',
    requestType: 'captureWallet',
    lang: 'vi',
  };
  return { ...body, signature: momoSign(momoRaw(MOMO_CREATE_FIELDS, body), o.secret) };
}

export function momoVerifyIpn(payload: Record<string, unknown>, accessKey: string, secret: string): boolean {
  const given = typeof payload['signature'] === 'string' ? payload['signature'] : '';
  if (!given) return false;
  return safeEqualHex(momoSign(momoRaw(MOMO_IPN_FIELDS, { ...payload, accessKey }), secret), given);
}

/* ───────────────────────── bank transfer (VietQR) ───────────────────────── */

/** Image URL of a VietQR code pre-filled with amount and the order code as transfer note. */
export function vietQrUrl(o: { bin: string; accountNo: string; accountName: string; amount: number; note: string }): string {
  const q = new URLSearchParams({ amount: String(o.amount), addInfo: o.note, accountName: o.accountName });
  return `https://img.vietqr.io/image/${encodeURIComponent(o.bin)}-${encodeURIComponent(o.accountNo)}-compact2.png?${q}`;
}

function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a.toLowerCase(), 'utf8');
  const y = Buffer.from(b.toLowerCase(), 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
}
