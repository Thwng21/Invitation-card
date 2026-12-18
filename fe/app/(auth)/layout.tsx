import { Logo } from "@/components/layout/Logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="absolute left-5 top-5 z-10 md:left-10 lg:left-auto lg:right-10">
        <Logo />
      </div>
      <main>{children}</main>
    </>
  );
}
