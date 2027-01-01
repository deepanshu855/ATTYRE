import { Link } from "react-router-dom";

export function ShopState({ title, children, retry, to, action }) {
  return <section className="shop-state" aria-live="polite">
    <h2>{title}</h2>{children && <p>{children}</p>}
    {retry && <button className="text-link" onClick={retry}>Try again</button>}
    {to && <Link className="text-link" to={to}>{action}</Link>}
  </section>;
}

export function Skeleton({ type = "rows", label = "Loading", count = 3 }) {
  return <div role="status" className={"skeletons " + type}>
    <span className="sr-only">{label}</span>
    {Array.from({ length: count }, (_, i) => <div className="skeleton-item" aria-hidden="true" key={i}>
      <i/><div><b/><b/></div>
    </div>)}
  </div>;
}
