import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { buyerId, useGetWishlistQuery } from "./wishlist.api";
import WishlistButton from "./WishlistButton";

export default function Wishlist() {
  const userId = useSelector(buyerId);
  const { currentData: products, isError, refetch } = useGetWishlistQuery(userId, { refetchOnMountOrArgChange: true });
  return (
    <main className="min-h-[65vh] bg-[#fbf9f6] px-6 py-12 text-[#1b1c1a] md:py-20">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 font-serif text-5xl">My wishlist</h1>
        {isError ? <p role="alert">Your wishlist could not be loaded. <button onClick={refetch} className="underline">Try again</button></p>
          : !products ? <p>Loading wishlist…</p>
          : !products.length ? <p>Your wishlist is empty. <Link to="/products" className="underline">Explore the collection</Link></p>
          : <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-8">
              {products.map(product => (
                <li key={product._id} className="relative">
                  <Link to={`/product/${product._id}`} className="block">
                    <div className="aspect-[4/5] bg-[#eae8e5]">
                      {product.images?.[0]?.url && <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <h2 className="mt-3 font-serif text-xl">{product.title}</h2>
                    {product.price && <p className="mt-1 text-sm">{product.price.currency} {product.price.amount.toLocaleString("en-IN")}</p>}
                    {!product.variants?.some(v => v.stock > 0) && <p className="text-sm text-[#7a6e63]">Out of stock</p>}
                  </Link>
                  <WishlistButton product={product} compact />
                </li>
              ))}
            </ul>}
      </div>
    </main>
  );
}
