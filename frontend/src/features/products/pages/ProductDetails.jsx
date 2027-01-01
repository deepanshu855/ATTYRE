import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useCart } from "../../cart/hooks/useCart";
import WishlistButton from "../../wishlist/WishlistButton";
import { ShopState, Skeleton } from "../../shared/components/ShopState";
import { useResource } from "../../shared/useResource";
import { getProductDetails, productRecommendation } from "../services/product.api";
import { applyPageMeta } from "../../../app/usePageMeta";
import ProductCard from "../components/ProductCard";

function Gallery({ images, title }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef(null);
  const current = images[index];
  const step = direction => setIndex(i => (i + direction + images.length) % images.length);
  return <div>
    <div className="gallery-frame">
      {current ? <button className="gallery-open" aria-label={`Enlarge image ${index+1} of ${title}`} onClick={() => dialog.current.showModal()}>
        <img key={current.url} src={current.url} alt={`${title}, view ${index+1}`}/><span className="gallery-size"><Maximize2 size={18}/></span>
      </button> : <span className="p-4">Image unavailable</span>}
    </div>
    {images.length > 1 && <>
      <div className="gallery-controls"><button aria-label="Previous image" onClick={() => step(-1)}><ChevronLeft/></button>
      <span aria-live="polite">{index+1} / {images.length}</span><button aria-label="Next image" onClick={() => step(1)}><ChevronRight/></button></div>
      <div className="gallery-thumbs">{images.map((img,i) => <button key={i} aria-label={`Show image ${i+1}`} aria-pressed={index === i} onClick={() => setIndex(i)}><img loading="lazy" src={img.url} alt=""/></button>)}</div>
    </>}
    <dialog className="zoom-dialog" ref={dialog} aria-label={`Enlarged view of ${title}`} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <button className="icon-button" aria-label="Close enlarged image" onClick={() => dialog.current.close()}><X/></button>
      {current && <img src={current.url} alt={title}/>}
    </dialog>
  </div>;
}

function PieceDetails({ product }) {
  const variants = product.variants ?? [];
  const [variant, setVariant] = useState(() => variants.find(v => v.stock > 0) ?? variants[0]);
  const [busy, setBusy] = useState(false);
  const user = useSelector(state => state.auth.user);
  const {handleAddItemToCart} = useCart();
  const navigate = useNavigate();
  const price = variant?.price ?? product.price;
  const pictures = variant?.images?.length ? variant.images : product.images ?? [];
  const attributes = {};
  for (const v of variants) for (const [key,value] of Object.entries(v.attributes ?? {})) (attributes[key] ??= new Set()).add(value);

  function select(key, value) {
    const options = variants.filter(v => v.attributes?.[key] === value);
    const matchesOthers = v => Object.entries(variant?.attributes ?? {}).every(([k,val]) => k === key || v.attributes?.[k] === val);
    setVariant(options.find(matchesOthers) ?? options.find(v => v.stock > 0) ?? options[0]);
  }
  async function add(buyNow) {
    if (!user) return navigate("/login", {state:{from:"/product/"+product._id}});
    if (busy || !variant?.stock) return;
    setBusy(true);
    try {
      const added = await handleAddItemToCart({productId:product._id, variantId:variant._id});
      if (buyNow && added) navigate("/cart");
    } finally { setBusy(false); }
  }
  useEffect(() => {
    applyPageMeta(product.title + " | ATTYRE", product.description || product.title, product.images?.[0]?.url);
  }, [product]);
  const structured = {"@context":"https://schema.org","@type":"Product", name:product.title,description:product.description,image:product.images?.map(img=>img.url)};
  return <>
    <script type="application/ld+json">{JSON.stringify(structured).replaceAll("<","\\u003c")}</script>
    <div className="product-layout">
      <Gallery key={variant?._id ?? product._id} images={pictures} title={product.title}/>
      <section className="product-info"><Link className="text-link" to="/products"><ArrowLeft size={14}/> Collection</Link>
        <h1>{product.title}</h1><p className="product-price">{price?.currency} {price?.amount?.toLocaleString("en-IN")}</p>
        {Object.entries(attributes).map(([key,values]) => <fieldset key={key}><legend>{key}{variant?.attributes?.[key] ? " · " + variant.attributes[key] : ""}</legend>
          {[...values].map(value => <button className="variant-option" key={value} aria-pressed={variant?.attributes?.[key] === value} onClick={() => select(key,value)}>{value}</button>)}
        </fieldset>)}
        <p role="status" className="text-sm">{variant?.stock > 0 ? `${variant.stock} in stock` : "Out of stock"}</p>
        <div className="product-actions">
          <button className="dark-action" disabled={busy || !(variant?.stock > 0)} onClick={()=>add(false)}>{busy ? "Adding to bag…" : "Add to bag"}</button>
          <button className="secondary-action" disabled={busy || !(variant?.stock > 0)} onClick={()=>add(true)}>Buy now</button>
          <WishlistButton product={product}/>
        </div>
        {product.description && <details open><summary>Product details</summary><p>{product.description}</p></details>}
      </section>
    </div>
  </>;
}

export default function ProductDetails() {
  const { id } = useParams();
  const request = useCallback(signal => getProductDetails(id, signal), [id]);
  const suggestions = useCallback(signal => productRecommendation(id,signal), [id]);
  const { data, error, loading, retry } = useResource(request);
  const { data: related } = useResource(suggestions);
  const missing = [400,404].includes(error?.response?.status) || (!loading && !error && !data?.product);
  return <main className="shop-shell">
    {loading ? <Skeleton type="detail" count={1} label="Loading product details"/> : missing ? <ShopState title="This piece is unavailable" to="/products" action="Browse the collection"/> :
      error ? <ShopState title="We couldn’t load this piece" retry={retry}/> : <PieceDetails key={id} product={data.product}/>}
    {data?.product && related?.products?.length > 0 && <section className="pb-16"><header className="section-heading"><h2>You may also like</h2></header>
      <div className="product-grid">{related.products.map(product => <ProductCard key={product._id} product={product}/>)}</div></section>}
  </main>;
}
