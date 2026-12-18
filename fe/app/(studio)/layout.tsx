import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Full-screen workspace (editor, story builder): no marketing header or footer. */
export default function StudioLayout({ children }: LayoutProps<"/">) {
  return <main id="main">{children}</main>;
}
