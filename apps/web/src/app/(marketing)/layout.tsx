import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

/* Public pages: sticky header, the page, footer. Pages end with <CtaBand />. */
export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const analytics = process.env.NEXT_PUBLIC_ANALYTICS !== "off";
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-sheet overflow-x-clip">
        {children}
      </main>
      <SiteFooter />
      {analytics ? (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      ) : null}
    </>
  );
}
