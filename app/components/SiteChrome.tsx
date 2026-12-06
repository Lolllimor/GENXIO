"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Nav from "./Nav";
import Footer from "./Footer";
import BackToTop from "./BackToTop";
import type { OrgSocialLink } from "@/lib/org-socials";

export default function SiteChrome({
  children,
  socials,
}: {
  children: React.ReactNode;
  socials: OrgSocialLink[];
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    document.documentElement.classList.toggle("is-admin", !!isAdmin);
    return () => document.documentElement.classList.remove("is-admin");
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <Nav />
      {/* keyed by route so each page fades in on navigation */}
      <div key={pathname} className="page-fade">
        {children}
      </div>
      <Footer socials={socials} />
      <BackToTop />
    </>
  );
}
