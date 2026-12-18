import { couponDiscount, priceLine, PricingError, shippingFee, type ProductForPricing } from './pricing.js';
import { momoCreateRequest, momoSign, momoVerifyIpn, vnpayPaymentUrl, vnpaySign, vnpayVerify } from '../payments/gateways.js';

const opt = (kind: string, code: string, unitSurcharge = 0, setupFee = 0, extra: Partial<{ isDefault: boolean; attributes: unknown; leadTimeDays: number }> = {}) => ({
  id: code, kind: kind as never, code, name: code, unitSurcharge, setupFee, leadTimeDays: extra.leadTimeDays ?? 0, attributes: extra.attributes ?? {}, isDefault: extra.isDefault ?? false,
});

const physical: ProductForPricing = {
  type: 'PHYSICAL',
  basePrice: 26000,
  minQuantity: 50,
  priceTiers: [
    { minQuantity: 50, unitPrice: 26000 },
    { minQuantity: 100, unitPrice: 24000 },
    { minQuantity: 200, unitPrice: 22000 },
  ],
  options: [
    opt('PAPER', 'paper-smooth-matte', 0, 0, { isDefault: true }),
    opt('PAPER', 'paper-cotton', 6000),
    opt('SIZE', 'size-a6', 0, 0, { isDefault: true }),
    opt('PRINT_METHOD', 'method-digital', 0, 0, { isDefault: true }),
    opt('PRINT_METHOD', 'method-offset', 0, 400000, { attributes: { minQty: 200 }, leadTimeDays: 2 }),
    opt('FINISHING', 'fin-gold-foil', 6000, 350000, { isDefault: true, leadTimeDays: 2 }),
    opt('FINISHING', 'fin-wax-seal', 8000, 0, { leadTimeDays: 1 }),
  ],
};

describe('pricing', () => {
  it('uses the quantity tier, option surcharges and one-off setup fees', () => {
    const line = priceLine(physical, 120, { PAPER: 'paper-cotton' });
    expect(line.baseUnitPrice).toBe(24000);
    expect(line.unitPrice).toBe(24000 + 6000 + 6000); // cotton + default gold foil
    expect(line.setupFees).toBe(350000);
    expect(line.lineTotal).toBe(36000 * 120 + 350000);
    expect(line.leadTimeDays).toBe(5);
  });

  it('enforces minimum quantities of the product and of the print method', () => {
    expect(() => priceLine(physical, 30)).toThrow(PricingError);
    expect(() => priceLine(physical, 150, { PRINT_METHOD: 'method-offset' })).toThrow(/200/);
    expect(priceLine(physical, 200, { PRINT_METHOD: 'method-offset' }).setupFees).toBe(750000);
  });

  it('rejects options that do not belong to the product', () => {
    expect(() => priceLine(physical, 60, { PAPER: 'fin-wax-seal' })).toThrow(PricingError);
    expect(() => priceLine(physical, 60, { FINISHING: ['paper-cotton'] })).toThrow(PricingError);
  });

  it('prices digital invitations once', () => {
    const digital: ProductForPricing = { type: 'DIGITAL', basePrice: 490000, minQuantity: 1, priceTiers: [], options: [] };
    expect(priceLine(digital, 1).lineTotal).toBe(490000);
    expect(() => priceLine(digital, 2)).toThrow(PricingError);
  });

  it('computes shipping and coupons', () => {
    expect(shippingFee(500000, true)).toBe(35000);
    expect(shippingFee(2_500_000, true)).toBe(0);
    expect(shippingFee(500000, false)).toBe(0);
    expect(couponDiscount({ discountType: 'PERCENT', value: 10, maxDiscount: 50000, minOrderTotal: 0 }, 1_000_000)).toBe(50000);
    expect(couponDiscount({ discountType: 'FIXED_AMOUNT', value: 100000, maxDiscount: null, minOrderTotal: 300000 }, 200000)).toBe(0);
    expect(couponDiscount({ discountType: 'FIXED_AMOUNT', value: 900000, maxDiscount: null, minOrderTotal: 0 }, 400000)).toBe(400000);
  });
});

describe('payment gateways', () => {
  it('builds a VNPay URL whose signature verifies, and rejects tampering', () => {
    const url = vnpayPaymentUrl({ baseUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html', tmnCode: 'TEST', secret: 'SECRET', amount: 490000, reference: 'TM1', orderInfo: 'Thanh toan don TM-1', returnUrl: 'http://localhost:3000/r', ipAddr: '::ffff:127.0.0.1', now: new Date('2027-01-01T00:00:00Z') });
    const params = Object.fromEntries(new URL(url).searchParams);
    expect(params.vnp_Amount).toBe('49000000');
    expect(params.vnp_CreateDate).toBe('20270101070000');
    expect(vnpayVerify(params, 'SECRET')).toBe(true);
    expect(vnpayVerify({ ...params, vnp_Amount: '100' }, 'SECRET')).toBe(false);
    expect(vnpaySign(params, 'SECRET')).toHaveLength(128);
  });

  it('signs MoMo requests and verifies IPN signatures', () => {
    const req = momoCreateRequest({ partnerCode: 'MOMO', accessKey: 'AK', secret: 'SK', amount: 1000, orderId: 'O1', orderInfo: 'x', redirectUrl: 'r', ipnUrl: 'i', requestId: 'R1' });
    expect(req.signature).toBe(momoSign('accessKey=AK&amount=1000&extraData=&ipnUrl=i&orderId=O1&orderInfo=x&partnerCode=MOMO&redirectUrl=r&requestId=R1&requestType=captureWallet', 'SK'));
    const ipn = { partnerCode: 'MOMO', orderId: 'O1', requestId: 'R1', amount: 1000, orderInfo: 'x', orderType: 'momo_wallet', transId: 99, resultCode: 0, message: 'ok', payType: 'qr', responseTime: 1, extraData: '' };
    const raw = 'accessKey=AK&amount=1000&extraData=&message=ok&orderId=O1&orderInfo=x&orderType=momo_wallet&partnerCode=MOMO&payType=qr&requestId=R1&responseTime=1&resultCode=0&transId=99';
    expect(momoVerifyIpn({ ...ipn, signature: momoSign(raw, 'SK') }, 'AK', 'SK')).toBe(true);
    expect(momoVerifyIpn({ ...ipn, amount: 1, signature: momoSign(raw, 'SK') }, 'AK', 'SK')).toBe(false);
  });
});
