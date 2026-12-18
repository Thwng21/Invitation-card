import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { couponDiscount, priceLine, PricingError, shippingFee, type PricedLine, type PrintSelection, type ProductForPricing } from './pricing.js';

export const productPricingSelect = {
  id: true,
  type: true,
  name: true,
  basePrice: true,
  minQuantity: true,
  isActive: true,
  templateId: true,
  priceTiers: { select: { minQuantity: true, unitPrice: true } },
  allowedPrintOptions: { select: { isDefault: true, printOption: { select: { id: true, kind: true, code: true, name: true, unitSurcharge: true, setupFee: true, leadTimeDays: true, attributes: true, isActive: true } } } },
  template: { select: { id: true, slug: true, name: true, status: true, category: { select: { name: true } } } },
} as const;

type ProductRow = {
  type: 'DIGITAL' | 'PHYSICAL' | 'BUNDLE';
  basePrice: number;
  minQuantity: number;
  priceTiers: { minQuantity: number; unitPrice: number }[];
  allowedPrintOptions: { isDefault: boolean; printOption: { id: string; kind: ProductForPricing['options'][number]['kind']; code: string; name: string; unitSurcharge: number; setupFee: number; leadTimeDays: number; attributes: unknown; isActive: boolean } }[];
};

export function toPricing(p: ProductRow): ProductForPricing {
  return {
    type: p.type,
    basePrice: p.basePrice,
    minQuantity: p.minQuantity,
    priceTiers: p.priceTiers,
    options: p.allowedPrintOptions.filter((a) => a.printOption.isActive).map((a) => ({ ...a.printOption, isDefault: a.isDefault })),
  };
}

export function price(p: ProductRow, quantity: number, selection?: PrintSelection): PricedLine {
  try {
    return priceLine(toPricing(p), quantity, selection);
  } catch (e) {
    if (e instanceof PricingError) throw new BadRequestException(e.message);
    throw e;
  }
}

@Injectable()
export class CartService {
  constructor(private readonly db: PrismaService) {}

  private async cartId(userId: string) {
    const cart = await this.db.cart.upsert({ where: { userId }, create: { userId }, update: {}, select: { id: true } });
    return cart.id;
  }

  async summary(userId: string) {
    const count = await this.db.cartItem.count({ where: { cart: { userId } } });
    return { itemCount: count };
  }

  /** Cart with every line re-priced from the current catalogue. */
  async view(userId: string) {
    const cart = await this.db.cart.findUnique({
      where: { userId },
      select: {
        couponCode: true,
        items: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, quantity: true, configuration: true, designId: true, design: { select: { id: true, title: true, document: true, status: true } }, product: { select: productPricingSelect } },
        },
      },
    });
    const items = (cart?.items ?? []).map((it) => {
      const sel = (it.configuration as { options?: PrintSelection } | null)?.options;
      let line: PricedLine | null = null;
      let problem: string | null = null;
      if (!it.product.isActive || it.product.template.status !== 'PUBLISHED') problem = 'Sản phẩm này hiện không còn bán';
      else {
        try {
          line = priceLine(toPricing(it.product), it.quantity, sel);
        } catch (e) {
          problem = (e as Error).message;
        }
      }
      const doc = it.design?.document as { pages?: unknown[] } | undefined;
      return {
        id: it.id,
        quantity: it.quantity,
        product: { id: it.product.id, type: it.product.type, name: it.product.name, minQuantity: it.product.minQuantity, template: it.product.template },
        design: it.design ? { id: it.design.id, title: it.design.title, preview: doc?.pages ? { ...doc, pages: doc.pages.slice(0, 1) } : null } : null,
        options: sel ?? null,
        availableOptions: it.product.type === 'PHYSICAL' ? toPricing(it.product).options.map(({ attributes: _a, ...o }) => o) : [],
        line,
        problem,
      };
    });

    const subtotal = items.reduce((s, i) => s + (i.line?.lineTotal ?? 0), 0);
    const physicalSubtotal = items.filter((i) => i.product.type === 'PHYSICAL').reduce((s, i) => s + (i.line?.lineTotal ?? 0), 0);
    const hasPhysical = items.some((i) => i.product.type === 'PHYSICAL');
    let shipping = shippingFee(physicalSubtotal, hasPhysical);
    let discount = 0;
    let coupon: { code: string; description: string | null; problem: string | null } | null = null;
    if (cart?.couponCode) {
      const c = await this.findCoupon(cart.couponCode, userId);
      if (c.ok) {
        discount = couponDiscount(c.coupon, subtotal);
        if (c.coupon.discountType === 'FREE_SHIPPING' && subtotal >= c.coupon.minOrderTotal) shipping = 0;
        coupon = { code: c.coupon.code, description: c.coupon.description, problem: null };
      } else coupon = { code: cart.couponCode, description: null, problem: c.reason };
    }
    return {
      items,
      totals: { subtotal, discount, shipping, grandTotal: Math.max(0, subtotal - discount + shipping) },
      coupon,
      hasPhysical,
      canCheckout: items.length > 0 && items.every((i) => i.line && !i.problem),
    };
  }

  /** Price preview for the print configurator; same code path as the cart. */
  async quote(input: { productId: string; quantity: number; options?: PrintSelection }) {
    const product = await this.db.product.findFirst({ where: { id: input.productId, isActive: true }, select: productPricingSelect });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return price(product, input.quantity, input.options);
  }

  async add(userId: string, input: { productId: string; designId?: string; quantity: number; options?: PrintSelection }) {
    const product = await this.db.product.findFirst({ where: { id: input.productId, isActive: true, template: { status: 'PUBLISHED' } }, select: productPricingSelect });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    if (input.designId) {
      const d = await this.db.design.findFirst({ where: { id: input.designId, userId, status: { not: 'ARCHIVED' } }, select: { templateId: true } });
      if (!d) throw new NotFoundException('Không tìm thấy thiết kế');
      if (d.templateId !== product.templateId) throw new BadRequestException('Thiết kế không thuộc mẫu của sản phẩm này');
    } else if (product.type === 'PHYSICAL') {
      throw new BadRequestException('Hãy cá nhân hoá thiết kế trước khi đặt in');
    }
    price(product, input.quantity, input.options); // validate now, re-priced at checkout

    const cartId = await this.cartId(userId);
    // One digital licence per design: adding again is a no-op.
    if (product.type === 'DIGITAL') {
      const existing = await this.db.cartItem.findFirst({ where: { cartId, productId: product.id, designId: input.designId ?? null } });
      if (existing) return { id: existing.id };
    }
    const count = await this.db.cartItem.count({ where: { cartId } });
    if (count >= 30) throw new BadRequestException('Giỏ hàng tối đa 30 sản phẩm');
    return this.db.cartItem.create({ data: { cartId, productId: product.id, designId: input.designId, quantity: input.quantity, configuration: input.options ? { options: input.options } : undefined }, select: { id: true } });
  }

  async update(userId: string, itemId: string, input: { quantity?: number; options?: PrintSelection }) {
    const item = await this.db.cartItem.findFirst({ where: { id: itemId, cart: { userId } }, select: { quantity: true, configuration: true, product: { select: productPricingSelect } } });
    if (!item) throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ');
    const options = input.options ?? (item.configuration as { options?: PrintSelection } | null)?.options;
    const quantity = input.quantity ?? item.quantity;
    price(item.product, quantity, options);
    await this.db.cartItem.update({ where: { id: itemId }, data: { quantity, configuration: options ? { options } : undefined } });
    return { id: itemId };
  }

  async remove(userId: string, itemId: string) {
    const { count } = await this.db.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
    if (!count) throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ');
  }

  async applyCoupon(userId: string, code: string) {
    const c = await this.findCoupon(code, userId);
    if (!c.ok) throw new BadRequestException(c.reason);
    await this.db.cart.upsert({ where: { userId }, create: { userId, couponCode: c.coupon.code }, update: { couponCode: c.coupon.code } });
    return this.view(userId);
  }

  async removeCoupon(userId: string) {
    await this.db.cart.updateMany({ where: { userId }, data: { couponCode: null } });
    return this.view(userId);
  }

  async findCoupon(code: string, userId: string) {
    const coupon = await this.db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    const now = new Date();
    if (!coupon || !coupon.isActive) return { ok: false as const, reason: 'Mã giảm giá không tồn tại' };
    if ((coupon.startsAt && coupon.startsAt > now) || (coupon.endsAt && coupon.endsAt < now)) return { ok: false as const, reason: 'Mã giảm giá đã hết hạn hoặc chưa đến thời gian áp dụng' };
    if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return { ok: false as const, reason: 'Mã giảm giá đã hết lượt sử dụng' };
    const mine = await this.db.couponRedemption.count({ where: { couponId: coupon.id, userId } });
    if (mine >= coupon.perUserLimit) return { ok: false as const, reason: 'Bạn đã dùng mã này rồi' };
    return { ok: true as const, coupon };
  }
}
