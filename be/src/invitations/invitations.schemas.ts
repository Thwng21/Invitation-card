import { z } from 'zod';

export const idParam = z.string().regex(/^[a-z0-9]{20,32}$/, 'invalid id');
export const slugParam = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, 'invalid slug');
const guestToken = z.string().regex(/^[a-z0-9-]{10,100}$/);
const isoDate = z.iso.datetime({ offset: true });

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.()-]/g, '').replace(/^\+84/, '0'))
  .pipe(z.string().regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ'));

export const createInvitationSchema = z.object({ designId: idParam, title: z.string().trim().min(2).max(120).optional() });

const venueSchema = z.object({
  name: z.string().trim().min(1).max(160),
  address: z.string().trim().min(1).max(300),
  mapUrl: z.url().max(600).optional(),
  notes: z.string().trim().max(500).optional(),
});

const questionSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,32}$/),
  label: z.string().trim().min(2).max(160),
  type: z.enum(['text', 'choice', 'number']),
  options: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  required: z.boolean().default(false),
});

export const updateInvitationSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    slug: z.string().trim().min(3).max(48),
    privacy: z.enum(['PUBLIC_LINK', 'GUESTS_ONLY', 'PASSWORD']),
    passcode: z.string().min(4).max(64).nullable(),
    eventStartsAt: isoDate.nullable(),
    eventEndsAt: isoDate.nullable(),
    venues: z.array(venueSchema).max(5),
    rsvpEnabled: z.boolean(),
    rsvpDeadline: isoDate.nullable(),
    rsvpQuestions: z.array(questionSchema).max(8),
    defaultMaxCompanions: z.number().int().min(0).max(20),
    allowGuestMessages: z.boolean(),
  })
  .partial();

export const statusSchema = z.object({ status: z.enum(['PUBLISHED', 'CLOSED', 'ARCHIVED']) });

export const guestSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập tên khách').max(120),
  salutation: z.string().trim().max(160).nullish(),
  email: z.email('Email không hợp lệ').max(200).nullish().or(z.literal('').transform(() => null)),
  phone: phone.nullish().or(z.literal('').transform(() => null)),
  group: z.string().trim().max(60).nullish(),
  maxCompanions: z.number().int().min(0).max(20).nullish(),
  note: z.string().trim().max(500).nullish(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
});
export const updateGuestSchema = guestSchema.partial();

export const guestIdsSchema = z.object({ guestIds: z.array(idParam).min(1).max(2000) });
export const markSentSchema = guestIdsSchema.extend({ channel: z.enum(['ZALO', 'MESSENGER', 'SMS', 'COPY_LINK', 'QR']) });
export const sendEmailSchema = guestIdsSchema.extend({ message: z.string().trim().max(1000).optional() });
export const importSchema = z.object({ fileName: z.string().max(200).default('danh-sach.csv'), csv: z.string().min(1).max(2_000_000), dryRun: z.boolean().default(false) });

/* public */
export const publicViewQuery = z.object({ guest: guestToken.optional(), passcode: z.string().max(64).optional() });
export const recordViewSchema = z.object({
  guest: guestToken.optional(),
  sessionKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  device: z.enum(['mobile', 'tablet', 'desktop']).optional(),
  referrer: z.string().max(300).optional(),
});
export const progressSchema = z.object({ sessionKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/), maxSceneIndex: z.number().int().min(0).max(60).optional(), durationMs: z.number().int().min(0).max(21_600_000).optional() });
export const rsvpSchema = z.object({
  guest: guestToken.optional(),
  passcode: z.string().max(64).optional(),
  name: z.string().trim().max(120).optional(),
  status: z.enum(['ATTENDING', 'DECLINED', 'MAYBE']),
  companions: z.number().int().min(0).max(20).default(0),
  message: z.string().trim().max(1000).optional(),
  contact: z.string().trim().max(120).optional(),
  answers: z.record(z.string().regex(/^[a-z0-9_-]{1,32}$/), z.union([z.string().max(500), z.number()])).optional(),
});
