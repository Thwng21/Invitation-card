import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";

const FORMATS = [
  {
    key: "print",
    index: "I",
    name: "Thiệp in",
    lede: "Cầm trên tay, giữ trong ngăn kéo hàng chục năm.",
    href: "/thiep?format=print",
    points: ["Giấy cotton 600gsm, giấy dó thủ công, giấy ánh nhũ", "In letterpress, offset hoặc kỹ thuật số", "Ép kim, dập nổi, xé mép, sáp niêm phong", "Duyệt bản in thử trước khi sản xuất, giao tận nơi"],
    tone: "bg-card",
  },
  {
    key: "digital",
    index: "II",
    name: "Thiệp online",
    lede: "Gửi trong một chạm, biết ngay ai đã xem và ai sẽ đến.",
    href: "/thiep?format=digital",
    points: ["Đường dẫn và mã QR riêng cho từng khách", "Hiển thị đúng tên và cách xưng hô của khách", "Xác nhận tham dự, số người đi cùng, lời nhắn", "Gửi qua Zalo, Messenger, email; nhắc lịch tự động"],
    tone: "bg-paper-deep",
  },
  {
    key: "story",
    index: "III",
    name: "Thiệp kể chuyện",
    lede: "Một thước phim cuộn bằng ngón tay, kể câu chuyện của riêng bạn.",
    href: "/thiep?format=story",
    points: ["Mở đầu điện ảnh, phong bì 3D mở ra", "Hành trình, thư viện ảnh, dòng thời gian", "Bản đồ địa điểm, đếm ngược, mã QR mừng cưới", "Tự sắp xếp cảnh, hiệu ứng chuyển cảnh, nhạc nền"],
    tone: "bg-night text-paper",
  },
] as const;

export function Formats() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-36" aria-labelledby="formats-title">
      <Reveal className="max-w-3xl">
        <p className="eyebrow">Ba cách để trao một lời mời</p>
        <h2 id="formats-title" className="mt-5 text-title">
          Giấy hay màn hình? <em className="italic text-oxblood">Cả hai</em>, từ cùng một thiết kế.
        </h2>
        <p className="mt-6 max-w-xl text-ink-soft">Bạn chỉnh sửa một lần, rồi chọn in, gửi online hoặc kết hợp. Màu sắc, chữ và bố cục giữ nguyên trên mọi định dạng.</p>
      </Reveal>
      <div className="mt-16 grid gap-3 lg:grid-cols-3">
        {FORMATS.map((f, i) => (
          <Reveal key={f.key} delay={i * 0.08} className={`flex flex-col rounded-[2px] p-8 md:p-10 ${f.tone}`}>
            <div className="flex items-baseline justify-between">
              <span className="font-serif text-2xl italic opacity-60">{f.index}</span>
              <span className={`eyebrow ${f.key === "story" ? "!text-paper/50" : ""}`}>{f.key === "story" ? "Cao cấp" : f.key === "print" ? "Thủ công" : "Tức thì"}</span>
            </div>
            <h3 className="mt-14 font-display text-5xl">{f.name}</h3>
            <p className={`mt-4 font-serif text-xl italic ${f.key === "story" ? "text-paper/75" : "text-ink-soft"}`}>{f.lede}</p>
            <ul className={`mt-10 flex-1 space-y-3 border-t pt-6 text-[0.9375rem] ${f.key === "story" ? "border-paper/15 text-paper/80" : "border-line text-ink-soft"}`}>
              {f.points.map((p) => (
                <li key={p} className="flex gap-3">
                  <span className={`mt-2 size-1 shrink-0 rotate-45 ${f.key === "story" ? "bg-gold" : "bg-oxblood"}`} />
                  {p}
                </li>
              ))}
            </ul>
            <ButtonLink href={f.href} variant={f.key === "story" ? "light" : "secondary"} className="mt-10 self-start" arrow>
              Xem mẫu {f.name.toLowerCase()}
            </ButtonLink>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
