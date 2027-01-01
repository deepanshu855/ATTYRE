import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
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

export default function CheckoutForm({ unavailable, onBusyChange }) {
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { Razorpay, error } = useRazorpay();
  const paymentReady = typeof window.Razorpay === "function";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [step, setStep] = useState("delivery");
  function processing(value) {
    locked.current = value;
    setBusy(value);
    onBusyChange(value);
  }
  const defaults = { name: user.fullName, email: user.email, phone: user.contact };

  async function pay(event) {
    event.preventDefault();
    if (locked.current || unavailable || !paymentReady || error) return;
    const shipping = Object.fromEntries(new FormData(event.currentTarget));
    processing(true);
    setStep("payment");
    setMessage("");
    try {
      const { order, keyId } = await createOrder(shipping);
      if (!active.current) return;
      if (!order?.id || !keyId || !order.currency || !(order.amount > 0)) throw new Error();
      let confirming = false;
      let failed = false;
      const checkout = new Razorpay({
        key: keyId, order_id: order.id, amount: order.amount, currency: order.currency,
        name: "ATTYRE", description: "Your order",
        prefill: { name: shipping.name, email: shipping.email, contact: shipping.phone },
        theme: { color: "#745a27" },
        modal: { ondismiss: () => {
          if (confirming) return;
          setMessage(failed ? "Payment failed. Check your order status before trying again." : "Payment window closed. You can review your details or check your order status.");
          setStep("delivery");
          processing(false);
        } },
        handler: async payment => {
          if (confirming) return;
          confirming = true;
          setStep("confirmation");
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
      checkout.on("payment.failed", () => { failed = true; setMessage("Payment failed. Check your order status before trying again."); });
      checkout.open();
    } catch (err) {
      const field = err.response?.data?.errors?.[0]?.path?.split(".").pop();
      const label = fields.find(([key]) => key === field)?.[1];
      setMessage(label ? "Please check your " + label.toLowerCase() + "." :
        "Checkout could not start. Check your order status before trying again.");
      setStep("delivery");
      processing(false);
    }
  }
  return (
    <form onSubmit={pay} className="mb-4 space-y-3">
      <p className="text-xs text-[#665f54]" role="status">{step === "delivery" ? "1 of 3 · Delivery" : step === "payment" ? "2 of 3 · Payment" : "3 of 3 · Confirming order"}</p>
      <h2 className="text-3xl font-[family-name:var(--display)]">Delivery details</h2>
      <div className="delivery-fields">{fields.map(([key, label, autoComplete, type, maxLength]) => (
        <label key={key} className={key === "street" || key === "name" ? "wide text-sm" : "text-sm"}>
          {label}
          <input name={key} type={type} autoComplete={autoComplete} defaultValue={defaults[key] ?? ""}
            required maxLength={maxLength} disabled={busy}
            className="mt-1 block w-full border border-[#d0c5b5] bg-white px-3 py-2" />
        </label>
      ))}</div>
      {(error || message) && <p role="alert" className="text-sm text-red-800">{message || "Payment service could not load. Refresh to retry."} <Link className="underline" to="/orders">My orders</Link></p>}
      <button disabled={busy || !paymentReady || !!error || unavailable}
        className="w-full bg-[#1b1c1a] py-4 text-xs uppercase tracking-widest text-white disabled:opacity-50">
        {error ? "Payment unavailable" : busy ? "Payment in progress…" : !paymentReady ? "Loading payment…" : "Pay and place order"}
      </button>
    </form>
  );
}
