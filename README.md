# Thiệp Mời Atelier — Premium Invitation Platform

Nền tảng thiệp mời cao cấp: thiệp in thủ công, thiệp online kể chuyện điện ảnh, trải nghiệm phong bì 3D, gửi thiệp cá nhân hoá cho từng khách và quản lý xác nhận tham dự.

| Thư mục | Nội dung |
|---|---|
| `fe/` | Next.js 16.5 · React 19 · Tailwind 4 · Three.js / React Three Fiber · GSAP · Motion · Lenis |
| `be/` | NestJS 12 · Prisma 7 · PostgreSQL (Supabase) |
| `docs/ARCHITECTURE.md` | Kiến trúc, mô hình dữ liệu, template engine, bảo mật, lộ trình |

## Chạy trên máy

```bash
# Backend (cổng 4000)
cd be
npm install --legacy-peer-deps
cp .env.example .env          # điền DATABASE_URL, DIRECT_URL (Supabase)…
npm run db:migrate && npm run db:seed
npm run start:dev

# Frontend (cổng 3000)
cd fe
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

Kiểm thử: `cd be && npm test && npm run test:e2e`.

Hợp đồng tài liệu thiết kế (Zod) nằm ở `be/src/templates/domain` và được đồng bộ sang `fe/lib/domain` bằng `npm run sync:domain` (trong `be`).
