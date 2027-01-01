import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { getAllProducts } from "../services/product.api";
import { useResource } from "../../shared/useResource";
import { ShopState, Skeleton } from "../../shared/components/ShopState";

const getSelection = signal => getAllProducts("", "", 1, 10, signal);

export default function Home() {
  const { data, error, loading, retry } = useResource(getSelection);
  const products = data?.products?.filter(product => product.variants?.length).slice(0, 9) ?? [];
  return <main>
    <section className="editorial-hero">
      <picture>
        <source media="(max-width: 600px)" srcSet="/editorial-mobile.jpg" />
        <img src="/editorial.jpg" alt="Tailored camel jacket with ivory trousers and a structured handbag" fetchPriority="high" />
      </picture>
      <div className="hero-copy">
        <h1>The New<br/><em>Standard.</em></h1>
        <Link className="dark-action" to="/products">Shop the collection <ArrowRight size={17}/></Link>
      </div>
    </section>
    <section className="shop-shell selection-section" id="selection" aria-labelledby="selection-title">
      <header className="section-heading"><h2 id="selection-title">Curated selection</h2><Link className="text-link" to="/products">View all <ArrowRight size={15}/></Link></header>
      {loading ? <Skeleton type="grid" label="Loading selected pieces"/> : error ? <ShopState title="The collection couldn’t load" retry={retry}>Please check your connection and try again.</ShopState> :
        products.length ? <div className="product-grid">{products.map((p,i) => <ProductCard key={p._id} product={p} index={i}/>)}</div> :
          <ShopState title="The selection is being updated" to="/products" action="Explore the collection"/>}
    </section>
  </main>;
}
