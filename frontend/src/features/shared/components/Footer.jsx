import { Link } from "react-router-dom";
export default function Footer() {
  return <footer className="store-footer"><div className="shop-shell">
    <Link className="wordmark" to="/">ATTYRE</Link>
    <nav aria-label="Footer navigation"><Link to="/products">Collection</Link><Link to="/wishlist">Wishlist</Link><Link to="/orders">Orders</Link><Link to="/account">Account</Link></nav>
    <small>© {new Date().getFullYear()} ATTYRE</small>
  </div></footer>;
}
