import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

export default function Account() {
  const user = useSelector(state => state.auth.user);
  return <main className="shop-shell catalog"><h1>My account</h1>
    <dl className="account-details">{[["Name",user.fullName],["Email",user.email],["Phone",user.contact]].filter(([,value]) => value).map(([key,value]) =>
      <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
    <div className="panel-links"><Link className="text-link" to="/orders">View orders</Link>
    {user.role === "buyer" ? <Link className="text-link" to="/wishlist">View wishlist</Link> : <Link className="text-link" to="/seller/dashboard">Seller dashboard</Link>}</div>
  </main>;
}
