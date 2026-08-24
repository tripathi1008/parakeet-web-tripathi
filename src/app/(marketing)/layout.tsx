import { Nav } from "@/components/marketing/nav";
import { Footer } from "@/components/marketing/footer";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-landing-surface dark:bg-background">
      <Nav />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
