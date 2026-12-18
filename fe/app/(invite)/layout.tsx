import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#f6f1e7", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Guest-facing invitations: full-bleed, no marketplace chrome. */
export default function InviteLayout({ children }: LayoutProps<"/">) {
  return <div id="main">{children}</div>;
}
