import { ShopState, Skeleton } from "../../shared/components/ShopState";
import ConfirmDialog from "../../shared/components/ConfirmDialog";
import { useResource } from "../../shared/useResource";
import { useState } from "react";
import { useProducts } from "../hooks/useProducts.js";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import { ChevronDown, Edit, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const tokens = {
  surface: "#fbf9f6",
  surfaceLow: "#f5f3f0",
  surfaceLowest: "#ffffff",
  surfaceHigh: "#eae8e5",
  surfaceHighest: "#e4e2df",
  onSurface: "#1b1c1a",
  onSurfaceVariant: "#4d463a",
  secondary: "#7A6E63",
  muted: "#70685e",
  primary: "#C9A96E",
  primaryDark: "#745a27",
  outlineVariant: "#d0c5b5",
  outline: "#7f7668",
};

const Dashboard = () => {
  const { handleGetSellerProducts, handleDeleteProduct } = useProducts();
  const products = useSelector((state) => state.product.sellerProducts) || [];
  const navigate = useNavigate();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  const {loading,error,retry} = useResource(handleGetSellerProducts);
  const [sort,setSort] = useState("newest");
  const [status,setStatus] = useState("all");
  const sorted = [...products].sort((a,b) => {
    if (sort === "price_low") return a.price.amount - b.price.amount;
    if (sort === "price_high") return b.price.amount - a.price.amount;
    const order = (a.createdAt || a._id).localeCompare(b.createdAt || b._id);
    return sort === "oldest" ? order : -order;
  });

  const activeProducts = status === "draft" ? [] : sorted.filter(p => p.variants && p.variants.length > 0);
  const draftProducts = status === "active" ? [] : sorted.filter(p => !p.variants || p.variants.length === 0);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const renderProductCard = (product, index) => (
    <motion.div
      key={product._id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group flex flex-col cursor-pointer relative"
      onClick={() => navigate(`/seller/product/${product._id}`)}
    >
      {/* Image Container */}
      <div 
        className="w-full aspect-[4/5] relative overflow-hidden mb-4"
        style={{ backgroundColor: tokens.surfaceHigh }}
      >
        {(!product.variants || product.variants.length === 0) && (
          <div className="absolute top-3 left-3 px-3 py-1.5 backdrop-blur-md bg-black/50 text-white text-[8px] uppercase tracking-[0.2em] font-bold z-10 border border-white/10">
            Action Required: Add Variant
          </div>
        )}
        {product.images && product.images.length > 0 ? (
          <img
            src={product.images[0].url}
            alt={product.title}
            className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${(!product.variants || product.variants.length === 0) ? 'opacity-70 grayscale-[0.3]' : ''}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[9px] uppercase font-bold tracking-[0.2em]" style={{ color: tokens.muted }}>
            No Image
          </div>
        )}
        
        {/* Hover Overlay Actions */}
        <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
          <button aria-label={"Edit " + product.title}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/90 backdrop-blur-sm text-black hover:bg-white hover:scale-105 transition-all"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/seller/product/${product._id}`);
            }}
          >
            <Edit size={14} strokeWidth={1.5} />
          </button>
          <button aria-label={"Delete " + product.title}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/90 backdrop-blur-sm text-red-500 hover:bg-white hover:scale-105 transition-all"
            onClick={(e) => {
              e.stopPropagation();
              setProductToDelete(product._id);
              setDeleteModalOpen(true);
            }}
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Card Details */}
      <div className="flex flex-col flex-1 px-1">
        <h3 
          className="text-[12px] uppercase tracking-[0.1em] font-medium truncate mb-1"
          style={{ color: tokens.onSurface }}
        >
          {product.title}
        </h3>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] font-bold tracking-[0.1em]" style={{ color: tokens.secondary }}>
            {product.price?.currency} {product.price?.amount?.toLocaleString() || 0}
          </p>
        </div>
        <p className="text-[9px] uppercase tracking-[0.15em] mt-auto" style={{ color: tokens.muted }}>
          Listed {formatDate(product.createdAt)}
        </p>
      </div>
    </motion.div>
  );

  return (
    <div 
      className="min-h-screen pb-16 selection:bg-[#C9A96E]/30"
      style={{ backgroundColor: tokens.surface, color: tokens.onSurface, fontFamily: "'Inter', sans-serif" }}
    >
      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 xl:px-20 pt-12 lg:pt-20">
        
        {/* Header Section */}
        <div className="mb-10">
          <h1
            className="font-light leading-[1.05] mb-2"
            style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(2.5rem, 5vw, 3.5rem)", color: tokens.onSurface }}
          >
            My Archive
          </h1>
          <p 
            className="text-[10px] uppercase tracking-[0.24em] font-medium" 
            style={{ color: tokens.muted }}
          >
            Manage your listed pieces
          </p>
          <div className="w-12 h-[1px] mt-6 opacity-50" style={{ backgroundColor: tokens.primary }}></div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10 pb-4 border-b" style={{ borderColor: tokens.surfaceHighest }}>
          <div className="flex items-center gap-3">
            <span className="text-[9px] uppercase tracking-[0.2em] font-bold" style={{ color: tokens.onSurface }}>
              Total Pieces
            </span>
            <span 
              className="px-2.5 py-1 text-[9px] font-bold rounded-sm flex items-center justify-center"
              style={{ backgroundColor: tokens.surfaceHigh, color: tokens.onSurfaceVariant }}
            >
              {products.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Sort Dropdown */}
            <div className="relative group">
              <select aria-label="Sort listed pieces" value={sort} onChange={e => setSort(e.target.value)}
                className="h-[36px] pl-4 pr-10 bg-transparent border rounded-none text-[9px] uppercase tracking-[0.15em] font-bold focus:outline-none transition-colors appearance-none cursor-pointer min-w-[150px]"
                style={{ borderColor: tokens.outlineVariant, color: tokens.onSurface }}
                onMouseEnter={(e) => e.target.style.borderColor = tokens.primary}
                onMouseLeave={(e) => e.target.style.borderColor = tokens.outlineVariant}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="price_high">Price: High to Low</option>
                <option value="price_low">Price: Low to High</option>
              </select>
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none" style={{ color: tokens.muted }}>
                <ChevronDown size={14} strokeWidth={1.5} />
              </div>
            </div>

            <select aria-label="Listing status" value={status} onChange={e => setStatus(e.target.value)} className="border p-2 text-xs">
              <option value="all">All listings</option><option value="active">Active</option><option value="draft">Drafts</option>
            </select>
          </div>
        </div>

        {/* Sections for Draft and Active Products */}
        {loading ? <Skeleton type="grid" label="Loading listings"/> : error ? <ShopState title="We couldn’t load your listings" retry={retry}/> : products.length > 0 ? (
          <div className="space-y-16">
            {!activeProducts.length && !draftProducts.length && <ShopState title="No listings match this filter"><button className="text-link" onClick={() => setStatus("all")}>Show all listings</button></ShopState>}
            {draftProducts.length > 0 && (
              <div>
                <h2 
                  className="text-[18px] font-light mb-6 border-b pb-4 flex items-center gap-3" 
                  style={{ fontFamily: "'Cormorant Garamond', serif", color: tokens.onSurface, borderColor: tokens.surfaceHighest }}
                >
                  Action Required <span className="text-[10px] uppercase tracking-[0.15em] font-bold px-2 py-1 bg-red-50 text-red-500 border border-red-100 rounded-sm font-sans" style={{fontFamily: "'Inter', sans-serif"}}>Not Listed</span>
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 lg:gap-8">
                  {draftProducts.map((product, index) => renderProductCard(product, index))}
                </div>
              </div>
            )}
            
            {activeProducts.length > 0 && (
              <div>
                {draftProducts.length > 0 && (
                  <h2 
                    className="text-[18px] font-light mb-6 border-b pb-4" 
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: tokens.onSurface, borderColor: tokens.surfaceHighest }}
                  >
                    Active Listings
                  </h2>
                )}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 lg:gap-8">
                  {activeProducts.map((product, index) => renderProductCard(product, index))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex-1 flex flex-col items-center justify-center gap-6 py-32"
          >
            <p
              className="text-4xl md:text-5xl font-light leading-tight text-center"
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                color: tokens.onSurface,
              }}
            >
              Your archive is empty.
            </p>
            <p
              className="text-[10px] uppercase tracking-[0.22em]"
              style={{ color: tokens.muted }}
            >
              List your first piece
            </p>
          </motion.div>
        )}

        {/* Footer Text */}
        {products.length > 0 && (
          <div className="mt-20 pt-10 flex flex-col items-center justify-center border-t" style={{ borderColor: tokens.surfaceHighest }}>
            <p className="text-[9px] uppercase tracking-[0.2em] font-bold" style={{ color: tokens.muted }}>
              End of list
            </p>
          </div>
        )}

        {deleteModalOpen && <ConfirmDialog title="Delete piece?" onClose={() => setDeleteModalOpen(false)} onConfirm={() => handleDeleteProduct(productToDelete)}>This piece will be permanently removed from your archive.</ConfirmDialog>}
      </div>
    </div>
  );
};

export default Dashboard;
