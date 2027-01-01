import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { getAllProducts } from "../services/product.api";
import { ShopState, Skeleton } from "../../shared/components/ShopState";
import { useResource } from "../../shared/useResource";
import ProductCard from "../components/ProductCard";

const sortNames = { relevance: "Relevance", lowToHigh: "Price, low to high", highToLow: "Price, high to low" };

export default function SearchResult() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search")?.trim() || "";
  const sort = Object.hasOwn(sortNames, params.get("sort")) ? params.get("sort") : "relevance";
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const request = useCallback(signal => getAllProducts(search, sort, page, 10, signal), [search, sort, page]);
  const { data, loading, error, retry } = useResource(request);
  const products = data?.products ?? [];
  function update(values) {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key,value] of Object.entries(values)) {
      if (value && value !== "relevance") next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  }
  return <main className="shop-shell catalog">
    <h1>{search ? "Search results" : "The collection"}</h1>
    <div className="catalog-tools">
      <form className="search-line" role="search" onSubmit={event => { event.preventDefault(); update({search: new FormData(event.currentTarget).get("search").trim()}); }}>
        <input key={search} name="search" type="search" aria-label="Search the collection" placeholder="Search the collection" defaultValue={search}/>
        <button aria-label="Submit search"><Search size={18}/></button>
      </form>
      <label>Sort by <select value={sort} onChange={event => update({sort:event.target.value})}>{Object.entries(sortNames).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    <div className="catalog-filters">
      <span aria-live="polite">{data && `${data.totalProducts} ${data.totalProducts === 1 ? "piece" : "pieces"}`}</span>
      {search && <button onClick={() => update({search:""})} aria-label={`Clear search for ${search}`}>{search}<X size={13}/></button>}
      {sort !== "relevance" && <button onClick={() => update({sort:""})}>{sortNames[sort]}<X size={13}/></button>}
      {(sort !== "relevance" || search || page > 1) && <button className="reset" onClick={() => setParams({})}>Clear all</button>}
    </div>
    {loading ? <Skeleton type="grid" label="Loading products"/> : error ? <ShopState title="We couldn’t load these pieces" retry={retry}>Please check your connection and try again.</ShopState> :
      products.length ? <div className="product-grid">{products.map((product,i) => <ProductCard key={product._id} product={product} index={i}/>)}</div> :
      <ShopState title={search ? "No matching pieces" : "No pieces on this page"} to={search || page > 1 ? "/products" : "/"} action={search || page > 1 ? "Browse all pieces" : "Return home"}>{search && "Try a different product name or a shorter search."}</ShopState>}
    {data?.totalPages > 1 && <nav className="pagination" aria-label="Collection pages">
      <button disabled={page === 1} onClick={() => update({page:page - 1})}>Previous</button>
      <label>Page <select aria-label="Select page" value={page} onChange={e => update({page:e.target.value})}>{Array.from({length:data.totalPages},(_,i) => <option key={i} value={i+1}>{i+1}</option>)}</select> of {data.totalPages}</label>
      <button disabled={page >= data.totalPages} onClick={() => update({page:page + 1})}>Next</button>
    </nav>}
  </main>;
}
