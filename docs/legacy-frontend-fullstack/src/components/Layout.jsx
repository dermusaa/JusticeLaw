import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import { useLenis } from "../animations/LenisProvider.jsx";

export default function Layout() {
  const { pathname, hash } = useLocation();
  const lenis = useLenis();

  // Scroll restoration + anchor links that work with Lenis.
  useEffect(() => {
    const target = hash ? document.querySelector(hash) : 0;
    if (lenis) lenis.scrollTo(target || 0, { immediate: !hash });
    else if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, lenis]);

  return (
    <>
      {import.meta.env.DEV && <div role="status" style={{background:"#e5b65b",color:"#17120b",textAlign:"center",padding:"8px 14px",fontSize:"13px",fontWeight:700}}>LOCAL PREVIEW — Sample content only. Login, contact submissions, and case management require the backend.</div>}
      <Navbar />
      <main id="main"><Outlet /></main>
      <Footer />
    </>
  );
}
