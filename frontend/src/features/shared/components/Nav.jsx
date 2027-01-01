import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useAuth } from "../../auth/hooks/useAuth";

export default function Nav() {
  const user = useSelector(state => state.auth.user);
  const location = useLocation();
  const navigate = useNavigate();
  const { handleLogout } = useAuth();
  const [panel, setPanel] = useState("");
  const header = useRef(null);
  const trigger = useRef(null);
  useEffect(() => { setPanel(""); }, [location.key]);
  useEffect(() => {
    if (!panel) return;
    const onKey = event => {
      if (event.key === "Escape") { setPanel(""); trigger.current?.focus(); }
    };
    const outside = event => { if (!header.current?.contains(event.target)) setPanel(""); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [panel]);
  function toggle(event, name) {
    trigger.current = event.currentTarget;
    setPanel(panel === name ? "" : name);
  }
  return <header className="masthead" ref={header}>
    <a className="skip-link" href="#content">Skip to content</a>
    <nav className="nav-inner" aria-label="Main navigation">
      <div className="nav-left">
        <button className="icon-button mobile-toggle" aria-label="Navigation menu" aria-expanded={panel === "menu"} onClick={e => toggle(e,"menu")}><Menu/></button>
        <NavLink className="desk-link" to="/products">Collection</NavLink>
        <Link className="desk-link" to="/#selection">The edit</Link>
      </div>
      <Link className="wordmark" aria-label="Attyre home" to="/">ATTYRE</Link>
      <div className="nav-right">
        <button className="icon-button" aria-label="Open search" aria-expanded={panel === "search"} onClick={e => toggle(e,"search")}><Search/></button>
        {user?.role === "buyer" && <Link className="icon-button desk-link" to="/wishlist" aria-label="My wishlist"><Heart/></Link>}
        <button className="icon-button desk-link" aria-label="Account menu" aria-expanded={panel === "account"} onClick={e => toggle(e,"account")}><UserRound/></button>
        <Link className="icon-button" to="/cart" aria-label="Shopping bag"><ShoppingBag/></Link>
      </div>
    </nav>
    {panel && <div className="nav-panel">
      <div className="panel-inner">
        {panel === "search" ? <form role="search" className="search-line" onSubmit={e => {
          e.preventDefault();
          const query = new FormData(e.currentTarget).get("search").trim();
          navigate(query ? "/products?search=" + encodeURIComponent(query) : "/products");
          setPanel("");
        }}>
          <input autoFocus type="search" name="search" aria-label="Search products" placeholder="Search products"/>
          <button aria-label="Submit search"><Search size={18}/></button>
        </form> : <div className="panel-links">
          {panel === "menu" && <Link to="/products">Shop the collection</Link>}
          {user ? <>
            <Link to="/account">My account</Link><Link to="/orders">My orders</Link>
            {user.role === "buyer" && <Link to="/wishlist">My wishlist</Link>}
            {user.role === "seller" && <><Link to="/seller/dashboard">Seller dashboard</Link><Link to="/seller/create">Create product</Link></>}
            <button onClick={async () => { if (await handleLogout()) { setPanel(""); navigate("/"); } }}>Sign out</button>
          </> : <><Link to="/login">Sign in</Link><Link to="/register">Create account</Link></>}
        </div>}
        <button className="icon-button" aria-label="Close panel" onClick={() => { setPanel(""); trigger.current?.focus(); }}><X/></button>
      </div>
    </div>}
  </header>;
}
