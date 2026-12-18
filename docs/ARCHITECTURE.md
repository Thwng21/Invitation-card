# Premium Invitation Platform — Architecture

Status: **Phase 1 complete** (architecture, database, template document contracts).
Last updated: 2026-12-18.

## 1. Repository layout

```
THIEPMOI/
├─ fe/   Next.js 16.5 (App Router, React 19.3, Tailwind 4) — storefront, editor, story builder, 3D, admin UI
├─ be/   NestJS 12 (ESM, Vitest) — REST API, workers, Prisma 7 + PostgreSQL
│  ├─ prisma/schema.prisma          the data model (50 tables)
│  ├─ prisma/migrations/            SQL migrations (initial: 20261218000000_init)
│  └─ src/templates/domain/         template document contracts + lock rules (Zod, tested)
└─ docs/ARCHITECTURE.md             this file
```

`fe` and `be` are separate git repositories. Shared contracts live in the backend
(`src/templates/domain`) and are published to the frontend as JSON Schema via
`GET /templates/schemas` (Zod 4 `z.toJSONSchema`), from which the frontend generates
its TypeScript types: one source of truth, no hand-copied types.

## 2. Stack decisions

| Concern | Choice | Notes |
|---|---|---|
| Web | Next.js 16.5, TypeScript, Tailwind 4 | RSC for catalog/SEO pages; client islands for editor/3D |
| Motion | GSAP (ScrollTrigger), Framer Motion, Lenis | GSAP for story timelines; Framer for UI transitions |
| 3D | Three.js, React Three Fiber, Drei | lazy-loaded; never on the critical path |
| API | NestJS 12, REST, Zod validation (`StandardSchemaValidationPipe`) | ESM; imports end in `.js` |
| DB | PostgreSQL 16 + Prisma 7.10 (`prisma-client` generator, `@prisma/adapter-pg`) | config in `be/prisma.config.ts` |
| Queues | BullMQ + Redis (`@nestjs/bullmq`) | render/export, guest import, reminders, outbox dispatch |
| Storage | Cloudinary or Supabase Storage behind a `StorageProvider` interface | signed direct uploads |
| Email | Resend behind a `Mailer` interface | |
| Realtime | Socket.IO gateway (`@nestjs/websockets`) | RSVP feed, render job progress |
| Payments | `PaymentProvider` interface: VNPay, MoMo, bank transfer (+ Stripe later) | |
| Observability | NestJS Observe (already wired in `app.module.ts`) | |

## 3. Backend modules

Modular monolith; one Nest module per capability, each owning its tables.

| Module | Owns (tables) | Responsibilities |
|---|---|---|
| `auth` | User, Session, AuthToken, OAuthAccount | register, login, rotating refresh sessions, verification, reset, RBAC guard |
| `users` | Address | profile, addresses, account dashboard data |
| `media` | Asset, Font, DecorElement | signed uploads, MIME sniffing, EXIF stripping, size limits, registry |
| `catalog` | Category, Collection, Template, TemplateMedia, Favorite | listing, search, filters, favorites |
| `templates` | TemplateVersion | template studio, document validation, versioning, publish workflow |
| `products` | Product, PriceTier, PrintOption, ProductPrintOption | pricing engine (base × tier + option surcharges + setup fees) |
| `cart` / `orders` | Cart, CartItem, Order, OrderItem, OrderStatusEvent, TemplateLicense | checkout, snapshots, licences |
| `promotions` | Coupon, CouponRedemption | coupon validation & redemption (transactional) |
| `payments` | Payment, PaymentEvent, PaymentProviderConfig | provider adapters, signed IPN handling, idempotency |
| `designs` | Design, DesignRevision | editor persistence, autosave, optimistic concurrency, restore |
| `rendering` | RenderJob | PNG/JPG/PDF/print-PDF export workers |
| `invitations` | Invitation, GuestGroup | publish snapshot, privacy, public viewer API |
| `guests` | Guest, GuestImport, Delivery, Reminder | guest lists, CSV/XLSX import, links, QR, sending |
| `rsvp` | RsvpResponse | responses, statistics |
| `analytics` | InvitationView | view tracking, funnels, admin reports |
| `production` | PrintJob, Shipment | proof approval, production board, shipping |
| `notifications` | Notification, OutboxEvent | in-app, email, sockets via transactional outbox |
| `cms` | ContentBlock, Testimonial, BlogPost, NewsletterSubscriber | homepage & editorial content |
| `admin` | AuditLog | admin endpoints compose the modules above; every mutation audited |

Rules (from the project's Nest skills): controllers do HTTP only; services hold rules;
queries scoped by owner (`where: { id, userId }`); unique violations → 409; cursor paging;
no HTTP calls inside DB transactions (use the outbox).

## 4. Data model highlights

The full schema is `be/prisma/schema.prisma` (commented). Key decisions:

- **Template ≠ TemplateVersion.** A template's content is stored in immutable versions.
  A customer's `Design` pins `templateVersionId`, so improving a template never breaks
  work in progress. Admins publish by pointing `Template.publishedVersionId` at a version.
- **Designs use optimistic concurrency.** Every save sends the `revision` it was based on;
  a stale tab gets 409 instead of overwriting newer work. Each save appends a
  `DesignRevision` (autosaves thinned by a job; named checkpoints kept) → version restore.
- **Orders are snapshots.** Names, prices, print options and address are copied into the
  order so catalogue edits never rewrite history. Money is `Int` in minor units (VND).
- **Invitations freeze a snapshot** at publish time: guests see the published version
  while the owner keeps editing a draft.
- **Payments are attempts.** Several per order; state changes only from signature-verified
  IPNs (or an admin confirming a bank transfer). `Payment.reference` is unique, so a
  duplicated IPN is idempotent. Every raw callback is kept in `PaymentEvent`.
- **Privacy:** viewer IPs stored only as salted hashes; tokens (sessions, resets,
  newsletter confirmations) stored only as hashes; provider secrets encrypted at rest.
- **Indexes** follow the access paths: catalog by `(status, popularity)`, GIN on tags,
  orders by `(userId, placedAt desc)`, RSVP by `(invitationId, status)`, etc.

## 5. Template engine — how hundreds of unique designs work without code

Every template version stores three validated documents (`be/src/templates/domain`):

1. **DesignDocument** (`design-document.schema.ts`) — the printable card.
   Millimetre geometry, bleed & safe margin, fold type, pages (front/back/inside/liner),
   a flat ordered list of layers (`text`, `image` photo slots with crop/mask/frame,
   `shape`, `decor` SVG ornaments with foil/emboss finishes, `group`), semantic
   **fields** (bride, date, venue …) bound to text layers, and **design tokens** — the
   template's own palette, type pairing and curated alternative palettes.
2. **StoryDocument** (`story-document.schema.ts`) — the cinematic scroll invitation:
   scenes of 15 types (opening, envelope, couple, story, timeline, gallery, details,
   location, countdown, rsvp, gift …), each with its own background (fill or video),
   layout variant, content blocks, enter transition, scroll mode (flow / pinned with
   length / parallax / snap) and a keyframe timeline driven by scroll progress.
3. **Experience3D** (`experience.schema.ts`) — the physical presentation: format
   (flat, folded, gate-fold, layered stack, envelope), paper (thickness, colour,
   roughness, texture, deckled/gilded edge), envelope (flap, liner page, wax seal),
   lighting & surface presets, glTF props, interaction, and a low-power fallback.

**Uniqueness lives in data + a renderer registry.** Each template brings its own art
(SVG/PNG/glTF assets), tokens, composition and motion timeline; the frontend has a
registry of scene *layouts* and block renderers. A genuinely new visual idea needs a new
layout added to the registry once; afterwards any number of templates can use it with
different art direction. Admins create templates in the studio by authoring documents
and uploading assets — no deploy.

**Locks preserve the composition.** Everything is locked unless the designer opts in,
per layer (`content`, `position`, `size`, `rotation`, `opacity`, `visibility`, `remove`,
and a style policy: allowed fonts, palette-only colours, font-size range, spacing,
alignment) and per document (which element types users may add and how many,
backgrounds, palette: none/curated/free, typography). `findLockViolations` and
`findStoryViolations` re-check every save server-side; the editor uses the same rules
for its UI. Covered by `design-locks.spec.ts` and `story-document.spec.ts`.

## 6. Rendering & export

- The **same renderer** (a DOM/SVG renderer of DesignDocument, shared by editor preview,
  viewer and export) runs in a headless Chromium worker for exports — guaranteeing
  WYSIWYG.
- PNG/JPG: screenshot at target DPI. Screen PDF: Chromium PDF.
- **Print PDF:** rendered at ≥300 DPI with bleed, crop marks and trim box (pdf-lib),
  then converted to CMYK with Ghostscript using the printer's ICC profile; preflight
  checks photo resolution against `minSourcePx` and text within the safe margin.
- 3D page textures come from the same render, so the 3D preview matches the print.

## 7. Personalised delivery & privacy

Personal URL: `/i/{invitation.slug}/{guest.slug}-{accessCode}` — e.g.
`/i/graduation-2027/nguyen-van-a-k7p2x9qm`.
The readable part is cosmetic; `accessCode` (random, ≥48 bits, unique) is the capability.
Wrong slug with right code → redirect to canonical; unknown code → 404 (no enumeration).
Codes can be revoked/regenerated per guest. Privacy modes: `GUESTS_ONLY` (default),
`PUBLIC_LINK`, `PASSWORD`. Public viewer pages are `noindex` by default and rate-limited.
QR codes encode the personal URL. Sharing: Zalo/Messenger share intents + copy link;
email via Resend; each send recorded as a `Delivery`.

## 8. Commerce flow

Cart → server-side price computation (never trust client prices) → `Order` snapshot
(PENDING_PAYMENT) → `Payment` attempt with provider checkout URL → provider IPN
(signature verified, amount checked, idempotent on `reference`) → order PAID →
outbox events: grant `TemplateLicense` for digital items, create `PrintJob`
(AWAITING_PROOF) for physical items, send confirmation email → proof approval →
production statuses → `Shipment` tracking.

## 9. Security baseline

Short-lived JWT access token (memory) + rotating refresh token in an httpOnly,
Secure, SameSite cookie with reuse detection; argon2id password hashing; roles
`CUSTOMER < DESIGNER < ADMIN < SUPER_ADMIN`; record-level ownership checks in services;
throttling on auth, RSVP and public viewer routes; uploads via signed URLs with MIME
sniffing, size caps, EXIF stripping and SVG sanitisation; audit log for admin and
security events; Helmet/CSP on the API; Zod validation on every input.

## 10. Frontend performance & motion principles

RSC + streaming for catalog/marketing; editor, story builder and 3D are client islands
loaded on demand. Three.js scenes: `frameloop="demand"`, KTX2/Draco assets, DPR capped,
`PerformanceMonitor` degrading quality, fallback to `Experience3D.fallback` when WebGL
is unavailable or the device is weak. `prefers-reduced-motion` turns story timelines
into static, fully readable scenes and disables idle 3D motion.

## 11. Local setup (backend)

Requires Node 22+. Database and storage: **Supabase** (project region ap-southeast-1).

```bash
cd be
npm install --legacy-peer-deps   # npm 10 has a peer-resolution bug with this tree
cp .env.example .env              # set DATABASE_URL / DIRECT_URL from Supabase → Connect
npx prisma migrate deploy         # applies prisma/migrations (uses DIRECT_URL)
npx prisma db seed                # categories, print catalogue, payment providers (idempotent)
npx prisma generate               # writes src/generated/prisma (git-ignored)
npm test                          # unit tests (Vitest)
npm run start:dev
```

- `DATABASE_URL` is used by the running app, `DIRECT_URL` by the Prisma CLI. Port 5432
  (session pooler) works for both; switch the app to the 6543 transaction pooler in production.
- **Row Level Security is enabled on every table with no policies** (migration
  `20261218010000_enable_rls`). This blocks Supabase's auto-generated REST API (anon key)
  from reading or writing data; only the NestJS API — connecting as the table owner — has access.
  Never add RLS policies or use the Supabase JS client against these tables from the browser.
- `SUPABASE_SERVICE_ROLE_KEY` is backend-only; the frontend never talks to Supabase directly.

## 12. Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Architecture, database, template document contracts — migrated & seeded on Supabase | ✅ done |
| 2 | Design system & homepage | next |
| 3 | Authentication & user management | |
| 4 | Marketplace & catalog | |
| 5 | Card editor | |
| 6 | Storytelling builder | |
| 7 | Three.js experiences | |
| 8 | Guests & personalised delivery | |
| 9 | RSVP & analytics | |
| 10 | Print production & payments | |
| 11 | Admin dashboard & template studio | |
| 12 | Testing, optimisation, deployment | |
