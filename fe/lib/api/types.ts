import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { StoryDocument } from "@/lib/domain/story-document.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";

export type CategoryIdentity = { palette: string[]; display: string; body: string; motion: string };

export type Category = {
  slug: string;
  name: string;
  nameEn: string | null;
  tagline: string | null;
  description?: string | null;
  identity: CategoryIdentity | null;
  templateCount: number;
};

export type TemplateCard = {
  id: string;
  slug: string;
  code: string;
  name: string;
  description: string | null;
  category: { slug: string; name: string };
  styleTags: string[];
  formats: { print: boolean; digital: boolean; story: boolean; threeD: boolean };
  isExclusive: boolean;
  priceFrom: number | null;
  favoriteCount: number;
  isFavorite: boolean;
  publishedAt: string | null;
  cover: { url: string; width: number | null; height: number | null; altText: string | null } | null;
  preview: DesignDocument | null;
  envelope: Experience3D["envelope"] | null;
};

export type PrintOption = {
  id: string;
  kind: "PAPER" | "THICKNESS" | "SIZE" | "PRINT_METHOD" | "ENVELOPE" | "FINISHING";
  code: string;
  name: string;
  description: string | null;
  attributes: Record<string, unknown>;
  unitSurcharge: number;
  setupFee: number;
  leadTimeDays: number;
  isDefault: boolean;
};

export type Product = {
  id: string;
  sku: string;
  type: "DIGITAL" | "PHYSICAL" | "BUNDLE";
  name: string;
  basePrice: number;
  currency: string;
  minQuantity: number;
  digitalFeatures: Record<string, unknown> | null;
  priceTiers: { minQuantity: number; unitPrice: number }[];
  printOptions: PrintOption[];
};

export type TemplateDetail = Omit<TemplateCard, "preview"> & {
  artDirection: string | null;
  tags: string[];
  version: { id: string; number: number };
  design: DesignDocument;
  story: StoryDocument | null;
  experience: Experience3D | null;
  gallery: { role: string; url: string; width: number | null; height: number | null; altText: string | null }[];
  products: Product[];
  related: TemplateCard[];
};

export type TemplateList = {
  items: TemplateCard[];
  page: number;
  limit: number;
  total: number;
  pageCount: number;
  facets: { styles: { value: string; count: number }[] };
};

export type Testimonial = { id: string; authorName: string; eventLabel: string | null; quote: string; rating: number | null };

export type HomeData = {
  categories: Category[];
  collections: { slug: string; title: string; subtitle: string | null; story: string | null; items: TemplateCard[] }[];
  trending: TemplateCard[];
  exclusive: TemplateCard[];
  testimonials: Testimonial[];
  blocks: Record<string, { type: string; content: unknown }>;
  stats: { templates: number; categories: number };
};

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: "CUSTOMER" | "DESIGNER" | "ADMIN" | "SUPER_ADMIN";
  emailVerified: boolean;
  avatarUrl: string | null;
};

export type ApiErrorBody = { statusCode: number; message: string | string[]; error?: string };
