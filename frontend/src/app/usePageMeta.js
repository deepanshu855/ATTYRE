import { useLayoutEffect } from "react";

const titles = {"/":"ATTYRE | The New Standard", "/products":"The collection", "/cart":"Shopping bag", "/orders":"My orders", "/account":"My account", "/wishlist":"My wishlist", "/login":"Sign in", "/register":"Create account", "/seller/create":"Create product", "/seller/dashboard":"Seller dashboard"};
const description = "Explore Attyre’s collection of clothing. Browse pieces, choose your fit and save your favourites.";

export function applyPageMeta(title, summary = description, image = "/editorial.jpg") {
  document.title = title;
  for (const [selector, value] of [
    ['meta[name="description"]',summary],['meta[property="og:title"]',title],['meta[property="og:description"]',summary],
    ['meta[property="og:image"]',new URL(image,window.location.origin).href]
  ]) document.querySelector(selector)?.setAttribute("content", value);
}
export function usePageMeta({pathname, search}) {
  useLayoutEffect(() => {
    const term = pathname === "/products" && new URLSearchParams(search).get("search");
    const title = term ? `Search for “${term}”` : titles[pathname] || (pathname.includes("/product/") ? "Product details" : "Page not found");
    applyPageMeta(pathname === "/" ? title : title + " | ATTYRE");
    const indexable = pathname === "/" || (pathname === "/products" && !search) || pathname.startsWith("/product/");
    document.querySelector('meta[name="robots"]').content = indexable ? "index,follow" : "noindex,follow";
  }, [pathname,search]);
}
