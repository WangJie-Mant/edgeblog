"use client";

import Link from "next/link";

export default function SiteTitleLink() {
  const markReturnHome = () => {
    try {
      window.sessionStorage.setItem("n4.returnHome", "true");
    } catch {
      // The link still works if session storage is unavailable.
    }
  };

  return (
    <Link href="/" className="site-title-link" aria-label="返回首页" onClick={markReturnHome}>
      N4
    </Link>
  );
}
