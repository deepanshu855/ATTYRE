import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useRazorpay } from "react-razorpay";
import { toast } from "react-toastify";
import { createOrder, verifyPaymentOrder } from "../cart/services/cart.api";
import { setCart } from "../cart/state/cart.slice";

const fields = [
  ["name", "Full name", "name", "text", 120],
  ["email", "Email", "email", "email", 254],
  ["phone", "Phone number", "tel", "tel", 30],
  ["street", "Street address", "street-address", "text", 250],
  ["city", "City", "address-level2", "text", 100],
  ["region", "State or region", "address-level1", "text", 100],
  ["postalCode", "Postal code", "postal-code", "text", 20],
  ["country", "Country", "country-name", "text", 100],
];

export default function CheckoutForm({ unavailable }) {
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { Razorpay, error } = useRazorpay();
  const paymentReady = typeof window.Razorpay === "function";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const defaults = { name: user.fullName, email: user.email, phone: user.contact };

  async function pay(event) {
    event.preventDefault();
    if (busy || unavailable) return;
    const shipping = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setMessage("");
    try {
      const { order, keyId } = await createOrder(shipping);
      const checkout = new Razorpay({
        key: keyId, order_id: order.id, amount: order.amount, currency: order.currency,
        name: "ATTYRE", description: "Your order",
        prefill: { name: shipping.name, email: shipping.email, contact: shipping.phone },
        theme: { color: "#745a27" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async payment => {
          try {
            const result = await verifyPaymentOrder(payment);
            if (result.cart) dispatch(setCart(result.cart));
            if (result.status === "paid") toast.success("Order confirmed. Thank you for shopping with ATTYRE.");
            else toast.info("View your payment status in My orders.");
          } catch {
            toast.info("Payment confirmation is pending. Check My orders before paying again.");
          }
          navigate("/orders");
        },
      });
      checkout.open();
    } catch (err) {
      const field = err.response?.data?.errors?.[0]?.path?.split(".").pop();
      setMessage(field ? "Check your " + (fields.find(([key]) => key === field)?.[1] ?? field).toLowerCase() + "." :
        err.response?.data?.message || "Checkout could not start. Please try again.");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={pay} className="mb-4 space-y-3">
      <h3 className="font-serif text-2xl">Delivery details</h3>
      {fields.map(([key, label, autoComplete, type, maxLength]) => (
        <label key={key} className="block text-sm">
          {label}
          <input name={key} type={type} autoComplete={autoComplete} defaultValue={defaults[key] ?? ""}
            required maxLength={maxLength} disabled={busy}
            className="mt-1 block w-full border border-[#d0c5b5] bg-white px-3 py-2" />
        </label>
      ))}
      {(error || message) && <p role="alert" className="text-sm text-red-800">{message || "Payment service could not load. Refresh to retry."}</p>}
      <button disabled={busy || !paymentReady || !!error || unavailable}
        className="w-full bg-[#1b1c1a] py-4 text-xs uppercase tracking-widest text-white disabled:opacity-50">
        {busy ? "Payment in progress…" : !paymentReady ? "Loading payment…" : "Pay and place order"}
      </button>
    </form>
  );
}
