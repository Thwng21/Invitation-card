"use client";

import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";

const STEPS = [
  { n: "01", title: "Chọn một tác phẩm", text: "Duyệt bộ sưu tập theo dịp, phong cách hay định dạng. Xem trước từng mẫu dưới dạng 3D, đúng chất liệu giấy." },
  { n: "02", title: "Kể theo cách của bạn", text: "Thay tên, ngày, địa điểm, tải ảnh lên, đổi bảng màu đã được nhà thiết kế tuyển chọn. Bố cục gốc luôn được giữ nguyên." },
  { n: "03", title: "Dựng câu chuyện", text: "Với thiệp kể chuyện: thêm cảnh, sắp xếp lại, chọn hiệu ứng chuyển cảnh và xem trước toàn bộ trải nghiệm cuộn." },
  { n: "04", title: "Gửi đến từng người", text: "Nhập danh sách khách từ Excel, mỗi người nhận đường dẫn và mã QR riêng. Theo dõi lượt xem và xác nhận tham dự theo thời gian thực." },
  { n: "05", title: "Hoặc in thủ công", text: "Chọn giấy, kỹ thuật in, phong bì và gia công. Duyệt bản in thử rồi theo dõi đơn đến tận tay." },
];

/** Sticky title with a progress line that draws as the steps scroll past. */
export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleY = useSpring(useTransform(scrollYProgress, [0, 1], [0, 1]), { stiffness: 120, damping: 30 });

  return (
    <section ref={ref} className="bg-paper-deep" aria-labelledby="how-title">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 py-28 md:px-10 md:py-36 lg:grid-cols-[1fr_1.3fr]">
        <div className="lg:sticky lg:top-28 lg:h-fit">
          <p className="eyebrow">Quy trình</p>
          <h2 id="how-title" className="mt-5 text-title">
            Từ ý tưởng đến <em className="italic text-oxblood">hộp thư</em> của khách
          </h2>
          <p className="mt-6 max-w-sm text-ink-soft">Năm bước, không cần biết thiết kế. Mọi thay đổi đều được lưu tự động và có thể khôi phục.</p>
        </div>
        <ol className="relative">
          <span className="absolute left-[1.1rem] top-2 bottom-2 w-px bg-line" aria-hidden />
          <motion.span className="absolute left-[1.1rem] top-2 bottom-2 w-px origin-top bg-oxblood" style={{ scaleY }} aria-hidden />
          {STEPS.map((s) => (
            <li key={s.n} className="relative grid grid-cols-[2.2rem_1fr] gap-6 pb-16 last:pb-0">
              <span className="relative z-10 mt-1 grid size-[2.2rem] place-items-center rounded-full border border-line bg-paper-deep font-serif text-sm italic">{s.n}</span>
              <div>
                <h3 className="font-display text-3xl">{s.title}</h3>
                <p className="mt-3 max-w-lg text-ink-soft">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
