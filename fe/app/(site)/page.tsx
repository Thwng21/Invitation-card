import { getHome } from "@/lib/api/public-data";
import { Hero } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { CategoryIndex } from "@/components/home/CategoryIndex";
import { Collections } from "@/components/home/Collections";
import { TemplateRail } from "@/components/home/TemplateRail";
import { Formats } from "@/components/home/Formats";
import { HowItWorks } from "@/components/home/HowItWorks";
import { BrandStory } from "@/components/home/BrandStory";
import { Testimonials } from "@/components/home/Testimonials";
import { Newsletter } from "@/components/home/Newsletter";

export default async function HomePage() {
  const home = await getHome();
  return (
    <>
      <Hero templateCount={home.stats.templates} />
      <Marquee categories={home.categories} />
      <CategoryIndex categories={home.categories} />
      <TemplateRail
        eyebrow="Được yêu thích nhất"
        title={<>Những mẫu thiệp <em className="italic text-oxblood">đang được chọn</em></>}
        items={home.trending}
        href="/thiep?sort=trending"
        dark
      />
      <Collections collections={home.collections} />
      <Formats />
      <TemplateRail eyebrow="Độc quyền" title="Chỉ có tại xưởng" items={home.exclusive} href="/thiep?exclusive=true" />
      <HowItWorks />
      <BrandStory />
      <Testimonials items={home.testimonials} />
      <Newsletter />
    </>
  );
}
