import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { apiPublic } from "./server";
import type { Category, HomeData, TemplateDetail, TemplateList } from "./types";

/** Cached public reads. Tags let admin mutations revalidate them on demand. */

export async function getHome(): Promise<HomeData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("home", "catalog");
  return apiPublic<HomeData>("/home");
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return apiPublic<Category[]>("/categories");
}

export async function getTemplates(query: string): Promise<TemplateList> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return apiPublic<TemplateList>(`/templates${query ? `?${query}` : ""}`);
}

export async function getTemplate(slug: string): Promise<TemplateDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", `template:${slug}`);
  try {
    return await apiPublic<TemplateDetail>(`/templates/${slug}`);
  } catch {
    return null;
  }
}
