import { Link } from "react-router-dom";
import WishlistButton from "../../wishlist/WishlistButton";

export default function ProductCard({ product, index = 0 }) {
  const images = product.images?.filter(image => image.url) ?? [];
  const inStock = product.variants?.some(variant => variant.stock > 0);
  return <article className="piece" style={{ "--i": Math.min(index, 5) }}>
    <Link to={`/product/${product._id}`} className="piece-link">
      <div className="piece-photo">
        {images[0] ? <img loading="lazy" decoding="async" src={images[0].url} alt="" /> : <span>Image unavailable</span>}
        {images[1] && <img className="alternate" loading="lazy" decoding="async" src={images[1].url} alt="" />}
        {!inStock && <span className="stock-label">Out of stock</span>}
      </div>
      <h3>{product.title}</h3>
      {product.price && <p>{product.price.currency} {Number(product.price.amount).toLocaleString("en-IN")}</p>}
    </Link>
    <WishlistButton product={product} compact />
  </article>;
}
