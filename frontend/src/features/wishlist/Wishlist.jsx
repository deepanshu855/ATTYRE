import { useSelector } from "react-redux";
import { buyerId, useGetWishlistQuery } from "./wishlist.api";
import { ShopState, Skeleton } from "../shared/components/ShopState";
import ProductCard from "../products/components/ProductCard";

export default function Wishlist() {
  const userId = useSelector(buyerId);
  const { currentData: products, isError, refetch } = useGetWishlistQuery(userId, {refetchOnMountOrArgChange:true});
  return <main className="shop-shell catalog"><h1>My wishlist</h1>
    {isError ? <ShopState title="We couldn’t load your wishlist" retry={refetch}/> :
      !products ? <Skeleton type="grid" label="Loading wishlist"/> :
      !products.length ? <ShopState title="Save a piece for later" to="/products" action="Explore the collection">Select the heart on any piece to keep it here.</ShopState> :
      <div className="product-grid">{products.map((product,index) => <ProductCard key={product._id} product={product} index={index}/>)}</div>}
  </main>;
}
