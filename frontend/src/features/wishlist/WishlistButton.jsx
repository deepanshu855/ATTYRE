import { Heart } from "lucide-react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { notifyRequestError } from "../shared/notifyRequestError";
import { buyerId, useGetWishlistQuery, useSetSavedMutation } from "./wishlist.api";

export default function WishlistButton({ product, compact = false }) {
  const userId = useSelector(buyerId);
  const role = useSelector(state => state.auth.user?.role);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentData, isFetching, isError, refetch } = useGetWishlistQuery(userId, { skip: !userId || role !== "buyer" });
  const [setSaved, { isLoading }] = useSetSavedMutation();
  if (role === "seller") return null;

  const saved = currentData?.some(item => item._id === product._id) ?? false;
  const label = saved ? "Remove from wishlist" : "Save to wishlist";
  async function toggle(event) {
    event.stopPropagation();
    if (!userId) return navigate("/login", {state:{from:location.pathname + location.search}});
    if (isError) {
      await refetch();
      return;
    }
    try {
      await setSaved({ userId, productId: product._id, saved: !saved }).unwrap();
      toast.success(saved ? "Removed from your wishlist." : "Saved to your wishlist.");
    } catch (err) {
      notifyRequestError(err, "We couldn't update your wishlist. Please try again.");
    }
  }
  return (
    <button type="button" onClick={toggle} aria-pressed={saved}
      aria-label={isError ? "Retry loading wishlist" : label + ": " + product.title}
      title={isError ? "Retry loading wishlist" : label} disabled={isLoading || isFetching}
      className={compact ? "absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full transition-transform active:scale-95 bg-white text-[#745a27] shadow-sm" :
        "flex h-12 w-full items-center justify-center gap-3 border border-[#d0c5b5] text-xs uppercase tracking-widest"}>
      <Heart size={18} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} />
      {!compact && (isError ? "Retry loading wishlist" : label)}
    </button>
  );
}
