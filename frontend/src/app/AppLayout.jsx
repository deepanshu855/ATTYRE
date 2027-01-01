import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Nav from "../features/shared/components/Nav";
import Footer from "../features/shared/components/Footer";
import { Skeleton } from "../features/shared/components/ShopState";

export default function AppLayout() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (hash === "#selection") document.getElementById("selection")?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, search, hash]);
  return <><Nav/><div id="content" tabIndex="-1"><Suspense fallback={<Skeleton label="Opening page"/>}><Outlet/></Suspense></div><Footer/></>;
}
