"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { getOrnament, OrnamentSvg } from "@/components/design/ornaments";

/** Brand manifesto with paper layers drifting at different depths. */
export function BrandStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], ["12%", "-18%"]);
  const y2 = useTransform(scrollYProgress, [0, 1], ["30%", "-30%"]);
  const rot = useTransform(scrollYProgress, [0, 1], [-6, 4]);
  const lotus = getOrnament("orn:lotus")!;
  const cloud = getOrnament("orn:auspicious-cloud")!;

  return (
    <section ref={ref} className="grain relative overflow-hidden bg-night text-paper" aria-labelledby="story-title">
      <motion.div style={{ y: y2, rotate: rot }} className="pointer-events-none absolute -left-24 top-24 w-[38vw] max-w-[520px] opacity-[0.14]">
        <OrnamentSvg ornament={lotus} colors={{ ink: "#d8c39b", accent: "#d8c39b", fill: "transparent" }} />
      </motion.div>
      <motion.div style={{ y: y1 }} className="pointer-events-none absolute -right-20 bottom-16 w-[30vw] max-w-[420px] opacity-[0.12]">
        <OrnamentSvg ornament={cloud} colors={{ ink: "#d8c39b", accent: "#d8c39b", fill: "transparent" }} />
      </motion.div>
      <div className="relative mx-auto max-w-[1100px] px-5 py-32 text-center md:px-10 md:py-48">
        <p className="eyebrow !text-paper/50">Tuyên ngôn</p>
        <h2 id="story-title" className="mx-auto mt-8 max-w-4xl font-display text-[clamp(2rem,4.4vw,4rem)] leading-[1.08]">
          Chúng tôi không bán mẫu thiệp. Chúng tôi thiết kế <em className="italic text-gold-soft">khoảnh khắc đầu tiên</em> của một ngày đáng nhớ: giây phút người nhận mở phong bì.
        </h2>
        <div className="mx-auto mt-16 grid max-w-3xl gap-10 text-left text-paper/70 sm:grid-cols-3">
          <p><span className="block font-display text-4xl text-paper">Độc bản</span><span className="mt-2 block text-sm">Không có hai mẫu nào chỉ khác nhau màu sắc. Mỗi thiết kế có bố cục, kiểu chữ và chuyển động riêng.</span></p>
          <p><span className="block font-display text-4xl text-paper">Bản địa</span><span className="mt-2 block text-sm">Chữ Song Hỷ, hoa sen, mây lành, giấy dó: vẻ đẹp Việt được kể lại bằng ngôn ngữ đương đại.</span></p>
          <p><span className="block font-display text-4xl text-paper">Chân thực</span><span className="mt-2 block text-sm">Bản xem trước 3D, tệp in đúng chuẩn và bản in thử được duyệt trước khi sản xuất.</span></p>
        </div>
      </div>
    </section>
  );
}
