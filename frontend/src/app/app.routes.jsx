// Route definitions mix lazy components with the router singleton.
/* oxlint-disable react/only-export-components */
import { lazy, Suspense } from "react";
import { createBrowserRouter, Outlet, useLocation } from "react-router-dom";
import Protected from "../features/auth/components/Protected";
import Home from "../features/products/pages/Home";
import AppLayout from "./AppLayout";
import { ShopState, Skeleton } from "../features/shared/components/ShopState";
import { usePageMeta } from "./usePageMeta";

const Login = lazy(() => import("../features/auth/pages/Login"));
const Register = lazy(() => import("../features/auth/pages/Register"));
const Account = lazy(() => import("../features/auth/pages/Account"));
const SearchResult = lazy(() => import("../features/products/pages/SearchResult"));
const ProductDetails = lazy(() => import("../features/products/pages/ProductDetails"));
const CreateProduct = lazy(() => import("../features/products/pages/CreateProduct"));
const Dashboard = lazy(() => import("../features/products/pages/Dashboard"));
const SellerProductDetails = lazy(() => import("../features/products/pages/SellerProductDetails"));
const Wishlist = lazy(() => import("../features/wishlist/Wishlist"));
const Orders = lazy(() => import("../features/orders/Orders"));
const Cart = lazy(() => import("../features/cart/pages/Cart"));

function Root() {
  const location = useLocation();
  usePageMeta(location);
  return <Suspense fallback={<Skeleton label="Opening page"/>}><Outlet/></Suspense>;
}

export const router = createBrowserRouter([{
  element: <Root/>,
  errorElement: <main className="shop-state"><h1>We couldn’t open this page</h1><p>Please reload the storefront to try again.</p><a className="text-link" href="/">Return to ATTYRE</a></main>,
  children: [
    {path:"/login", element:<Login/>}, {path:"/register", element:<Register/>},
    {element:<AppLayout/>, children:[
      {index:true, element:<Home/>}, {path:"products", element:<SearchResult/>}, {path:"product/:id", element:<ProductDetails/>},
      {path:"cart", element:<Protected><Cart/></Protected>}, {path:"orders", element:<Protected><Orders/></Protected>},
      {path:"account", element:<Protected><Account/></Protected>}, {path:"wishlist", element:<Protected role="buyer"><Wishlist/></Protected>},
      {path:"seller/dashboard", element:<Protected role="seller"><Dashboard/></Protected>},
      {path:"seller/create", element:<Protected role="seller"><CreateProduct/></Protected>},
      {path:"seller/product/:id", element:<Protected role="seller"><SellerProductDetails/></Protected>},
      {path:"*", element:<main><ShopState title="Page not found" to="/products" action="Shop the collection">This address may have changed.</ShopState></main>}
    ]}
  ]
}]);
