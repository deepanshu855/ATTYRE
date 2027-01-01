import { useResource } from "../../shared/useResource";
import { Skeleton, ShopState } from "../../shared/components/ShopState";
import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useCart } from "../hooks/useCart.js";
import { useNavigate } from "react-router";
import { Plus, Minus, X, ArrowRight, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import CheckoutForm from "../../orders/CheckoutForm";
import { notifyRequestError } from "../../shared/notifyRequestError";

/* ─── Inline styles & tokens matching the "Avenue Montaigne" design system ─── */
const tokens = {
  surface: "#fbf9f6",
  surfaceLow: "#f5f3f0",
  surfaceLowest: "#ffffff",
  surfaceHigh: "#eae8e5",
  surfaceHighest: "#e4e2df",
  onSurface: "#1b1c1a",
  onSurfaceVariant: "#4d463a",
  secondary: "#7A6E63",
  muted: "#6e655a",
  primary: "#C9A96E",
  primaryDark: "#745a27",
  outlineVariant: "#d0c5b5",
  outline: "#7f7668",
};

const Cart = () => {
  const cartItems = useSelector((state) => state.cart.items);
  const [checkout, setCheckout] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [paying, setPaying] = useState(false);
  const checkoutHeading = useRef(null);
  const checkoutButton = useRef(null);
  const visitedCheckout = useRef(false);
  useEffect(() => {
    if (checkout) {
      visitedCheckout.current = true;
      checkoutHeading.current?.focus();
      window.scrollTo(0,0);
    } else if (visitedCheckout.current) checkoutButton.current?.focus();
  }, [checkout]);
  const {
    handleGetCart,
    handleIncrementItemQuantity,
    handleDecrementItemQuantity,
    handleDeleteItemInCart,
  } = useCart();
  const navigate = useNavigate();

  const {loading,error,retry} = useResource(handleGetCart);

  async function changeQuantity(change, line) {
    if (updating || paying) return;
    setUpdating(true);
    try {
      await change(line);
    } catch (err) {
      if (change !== handleDeleteItemInCart) notifyRequestError(err, "We couldn't update your cart. Please try again.");
      await handleGetCart().catch(() => {});
    } finally {
      setUpdating(false);
    }
  }

  /* ─── Derived totals ─── */
  const cartTotal = useSelector((state) => state.cart.totalPrice);
  const subtotal = cartTotal ?? 0;

  const totalPieces = cartItems.reduce((total, item) => total + item.quantity, 0);

  /* ─── Helpers ─── */
  const getVariantDetails = (product, variantId) => {
    if (!product?.variants || !variantId) return null;
    return product.variants.find((v) => v._id === variantId) ?? null;
  };

  const getDisplayImage = (product, variant) => {
    if (variant?.images?.length) return variant.images[0].url;
    if (product?.images?.length) return product.images[0].url;
    return null;
  };

  const formatCurrency = (amount, currency = "INR") =>
    `${currency} ${Number(amount).toLocaleString("en-IN")}`;

  const unavailable = cartItems.some(item => item.quantity > (getVariantDetails(item.product, item.variant)?.stock ?? 0));
  const currency = cartItems[0]?.price?.currency;
  if (error) return <ShopState title="We couldn’t load your bag" retry={retry}/>;
  if (loading) return <main className="shop-shell selection-section"><Skeleton label="Loading bag"/></main>;

  if (!cartItems.length) return <main><ShopState title="Your bag is empty" to="/products" action="Explore the collection">Choose a piece and select your size to add it to your bag.</ShopState></main>;

  if (checkout) return <main className="shop-shell catalog">
    <button className="text-link mb-5" disabled={paying} onClick={() => setCheckout(false)}><ArrowLeft size={15}/> Back to bag</button>
    <h1 ref={checkoutHeading} tabIndex="-1">Checkout</h1>
    <div className="checkout-layout">
      <CheckoutForm unavailable={unavailable || updating} onBusyChange={setPaying}/>
      <aside className="checkout-summary" aria-label="Order summary">
        <h2>Order summary</h2>
        <ul>{cartItems.map(item => {
          const variant = getVariantDetails(item.product,item.variant);
          const image = getDisplayImage(item.product,variant);
          return <li key={item._id}>{image && <img src={image} alt=""/>}<div><strong>{item.product?.title}</strong>
            <p>{Object.values(variant?.attributes ?? {}).join(" / ")}</p><p>Qty {item.quantity} × {formatCurrency(item.price?.amount,item.price?.currency)}</p></div></li>;
        })}</ul>
        <p className="flex justify-between gap-3 border-t pt-3"><strong>Total</strong><span>{formatCurrency(subtotal,currency)}</span></p>
      </aside>
    </div>
  </main>;

  return (
    <>
      {/* Google Fonts */}

      <div
        className="min-h-screen pb-24 selection:bg-[#C9A96E]/30"
        style={{
          backgroundColor: tokens.surface,
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* ── Main Content ── */}
        <div className="max-w-7xl mx-auto px-8 lg:px-16 xl:px-24 pt-12 lg:pt-20">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-20 items-start">
            {/* ═══════════════════════════════════════════════
                            LEFT COLUMN — Cart Items (65%)
                        ═══════════════════════════════════════════════ */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="w-full lg:w-[65%]"
            >
              {/* Heading */}
              <div className="mb-10">
                <h1
                  className="font-light leading-[1.05] mb-2"
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    color: tokens.onSurface,
                    fontSize: "clamp(2.5rem, 5vw, 3.5rem)",
                  }}
                >
                  Your bag
                </h1>
                <p
                  className="text-[10px] uppercase tracking-[0.24em] font-medium"
                  style={{ color: tokens.muted }}
                >
                  {totalPieces} {totalPieces === 1 ? "piece" : "pieces"}
                </p>
              </div>

              {/* ── Cart Item List ── */}
              <div className="flex flex-col gap-6">
                {cartItems.map((item) => {
                  const {
                    product,
                    variant: variantId,
                    price,
                    product: { _id },
                  } = item;
                  const variantDetail = getVariantDetails(product, variantId);
                  const imageUrl = getDisplayImage(product, variantDetail);
                  const displayPrice = price; // From API response
                  const qty = item.quantity;
                  const attributes = variantDetail?.attributes ?? {};
                  const stock = variantDetail?.stock ?? 0;

                  return (
                    <div
                      key={item._id}
                      className="flex gap-3 sm:gap-6 md:gap-8 p-3 sm:p-6 md:p-8 transition-all duration-300"
                      style={{ backgroundColor: tokens.surfaceLow }}
                    >
                      {/* Product Image */}
                      <div
                        className="flex-shrink-0 overflow-hidden"
                        style={{
                          width: "clamp(64px, 15vw, 160px)",
                          aspectRatio: "4/5",
                          backgroundColor: tokens.surfaceHighest,
                        }}
                      >
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={product?.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center"
                            style={{ backgroundColor: tokens.surfaceHigh }}
                          />
                        )}
                      </div>

                      {/* Product Info */}
                      <div className="min-w-0 flex-1 flex flex-col justify-between break-words">
                        <div>
                          {/* Title */}
                          <h2
                            className="font-light leading-tight mb-3"
                            style={{
                              fontFamily: "'Cormorant Garamond', serif",
                              fontSize: "clamp(1.2rem, 2.5vw, 1.6rem)",
                              color: tokens.onSurface,
                            }}
                          >
                            {product?.title}
                          </h2>

                          {/* Variant Attribute Chips */}
                          {Object.keys(attributes).length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-3">
                              {Object.entries(attributes).map(([key, val]) => (
                                <span
                                  key={key}
                                  className="px-3 py-1 text-[9px] uppercase tracking-[0.18em] font-medium"
                                  style={{
                                    backgroundColor: tokens.surfaceHigh,
                                    color: tokens.onSurface,
                                  }}
                                >
                                  {val}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Price */}
                          <p
                            className="text-[11px] uppercase tracking-[0.2em] font-medium mb-1"
                            style={{ color: tokens.onSurface }}
                          >
                            {displayPrice
                              ? formatCurrency(
                                displayPrice.amount,
                                displayPrice.currency,
                              )
                              : "—"}
                          </p>

                          {/* Stock */}
                          {stock !== undefined && (
                            <p
                              className="text-[10px] uppercase tracking-[0.15em] mb-4"
                              style={{ color: tokens.muted }}
                            >
                              {stock > 0 ? `${stock} in stock` : "Out of stock"}
                            </p>
                          )}
                        </div>

                        {/* Bottom Row: Quantity + Remove */}
                        <div className="flex items-center justify-between flex-wrap gap-4">
                          {/* Quantity Stepper */}
                          <div
                            className="flex items-center"
                            style={{
                              border: `1px solid ${tokens.outlineVariant}`,
                            }}
                          >
                            <button
                              id={`qty-dec-${item._id}`}
                              disabled={updating || paying || qty <= 1}
                              onClick={() => {
                                changeQuantity(handleDecrementItemQuantity, {
                                  productId: _id,
                                  variantId,
                                });
                              }}
                              className="w-9 h-9 flex items-center justify-center transition-colors hover:opacity-60"
                              style={{
                                color: tokens.onSurface,
                                borderRight: `1px solid ${tokens.outlineVariant}`,
                              }}
                              aria-label="Decrease quantity"
                            >
                              <Minus size={12} strokeWidth={1.5} />
                            </button>
                            <span
                              className="w-10 text-center text-[11px] tracking-[0.12em] font-medium select-none"
                              style={{ color: tokens.onSurface }}
                            >
                              {qty}
                            </span>
                            <button
                              id={`qty-inc-${item._id}`}
                              disabled={updating || paying || qty >= stock}
                              onClick={() =>
                                changeQuantity(handleIncrementItemQuantity, {
                                  productId: _id,
                                  variantId,
                                })
                              }
                              className="w-9 h-9 flex items-center justify-center transition-colors hover:opacity-60"
                              style={{
                                color: tokens.onSurface,
                                borderLeft: `1px solid ${tokens.outlineVariant}`,
                              }}
                              aria-label="Increase quantity"
                            >
                              <Plus size={12} strokeWidth={1.5} />
                            </button>
                          </div>

                          {/* Remove */}
                          <button
                            id={`remove-${item._id}`} disabled={updating || paying}
                            onClick={() => {
                              changeQuantity(handleDeleteItemInCart, {
                                productId: _id,
                                variantId,
                              });
                            }}
                            className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] font-bold transition-all duration-200 hover:opacity-60"
                            style={{ color: tokens.muted }}
                          >
                            <X size={12} strokeWidth={1.5} />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* ═══════════════════════════════════════════════
                            RIGHT COLUMN — Order Summary (35%, Sticky)
                        ═══════════════════════════════════════════════ */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
              className="w-full lg:w-[35%] lg:sticky lg:top-28"
            >
              <div
                className="p-8"
                style={{
                  backgroundColor: tokens.surfaceLowest,
                  boxShadow: "0 20px 40px rgba(27,28,26,0.04)",
                }}
              >
                {/* Heading */}
                <h2
                  className="font-light mb-6"
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontSize: "1.75rem",
                    color: tokens.onSurface,
                  }}
                >
                  Order summary
                </h2>

                {/* Tonal divider */}
                <div
                  className="mb-6"
                  style={{ height: 1, backgroundColor: tokens.surfaceHighest }}
                />

                {/* Line items */}
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex justify-between items-baseline">
                    <span
                      className="text-[10px] uppercase tracking-[0.18em]"
                      style={{ color: tokens.secondary }}
                    >
                      Subtotal
                    </span>
                    <span
                      className="text-[11px] uppercase tracking-[0.12em] font-medium"
                      style={{ color: tokens.onSurface }}
                    >
                      {formatCurrency(subtotal, currency)}
                    </span>
                  </div>

                </div>

                {/* Total divider */}
                <div
                  className="mb-6"
                  style={{ height: 1, backgroundColor: tokens.surfaceHighest }}
                />

                {/* Grand Total */}
                <div className="flex justify-between items-baseline mb-8">
                  <span
                    className="text-[10px] uppercase tracking-[0.22em] font-medium"
                    style={{ color: tokens.onSurface }}
                  >
                    Total
                  </span>
                  <span
                    className="text-base uppercase tracking-[0.18em] font-medium"
                    style={{ color: tokens.onSurface }}
                  >
                    {formatCurrency(subtotal, currency)}
                  </span>
                </div>

                {unavailable && <p role="alert" className="mb-4 text-sm">Update or remove unavailable quantities before checkout.</p>}
                <button
                  id="proceed-checkout" ref={checkoutButton}
                  className="w-full py-4 mb-3 flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.25em] font-bold transition-all duration-300 group"
                  style={{
                    backgroundColor: tokens.onSurface,
                    color: tokens.surface,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = tokens.primary;
                    e.currentTarget.style.color = tokens.surfaceLowest;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = tokens.onSurface;
                    e.currentTarget.style.color = tokens.surface;
                  }}
                  disabled={unavailable || updating}
                  onClick={() => setCheckout(true)}
                >
                  Proceed to Checkout
                  <ArrowRight
                    size={14}
                    strokeWidth={1.5}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>

                {/* Secondary ghost CTA */}
                <button
                  id="continue-shopping"
                  className="w-full py-4 text-[11px] uppercase tracking-[0.25em] font-medium transition-all duration-300"
                  style={{
                    backgroundColor: "transparent",
                    border: `1px solid ${tokens.outlineVariant}`,
                    color: tokens.onSurface,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = tokens.primary;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = tokens.outlineVariant;
                  }}
                  onClick={() => navigate("/products")}
                >
                  Continue Shopping
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Cart;
