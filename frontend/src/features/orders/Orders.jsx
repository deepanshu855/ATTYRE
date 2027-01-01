import { ShopState, Skeleton } from "../shared/components/ShopState";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { setCart } from "../cart/state/cart.slice";

const labels = {
  paid: "Paid", pending: "Awaiting payment confirmation", failed: "Payment failed",
  refund_pending: "Sold out · Refund pending", refund_requested: "Sold out · Refund requested",
  refunded: "Sold out · Refunded",
};
const money = price => price && new Intl.NumberFormat("en-IN", { style: "currency", currency: price.currency }).format(price.amount);

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [attempt,setAttempt] = useState(0);
  const [checking, setChecking] = useState("");
  const [notice, setNotice] = useState("");
  const dispatch = useDispatch();
  useEffect(() => {
    setError("");
    const controller = new AbortController();
    axios.get("/api/orders", { signal: controller.signal }).then(({ data }) => {
      if (!Array.isArray(data?.orders)) throw new Error("Invalid order history");
      setOrders(data.orders);
    })
      .catch(err => { if (!axios.isCancel(err)) setError("Your orders could not be loaded. Please refresh to retry."); });
    return () => controller.abort();
  }, [attempt]);

  async function check(id) {
    setChecking(id);
    setNotice("");
    try {
      const { data } = await axios.post(`/api/orders/${id}/check-payment`);
      setOrders(previous => previous.map(order => order._id === id ? { ...order, status: data.status } : order));
      if (data.cart) dispatch(setCart(data.cart));
      if (data.status === "pending") setNotice("Payment has not been confirmed yet.");
    } catch {
      setNotice("Payment status is unavailable. Try again shortly.");
    } finally {
      setChecking("");
    }
  }

  return (
    <main className="min-h-[65vh] bg-[#fbf9f6] px-6 py-12 text-[#1b1c1a] md:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-8 text-5xl font-[family-name:var(--display)]">My orders</h1>
        {error ? <ShopState title="We couldn’t load your orders" retry={() => setAttempt(n => n + 1)}/> : !orders ? <Skeleton label="Loading orders"/> : !orders.length &&
          <ShopState title="Your first order starts here" to="/products" action="Explore the collection">Once you place an order, you can track its payment status and delivery details here.</ShopState>}
        {notice && <p role="status" className="mb-4">{notice}</p>}
        {orders?.map(order => (
          <article key={order._id} className="mb-6 border border-[#e4e2df] bg-white p-5 sm:p-8">
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4e2df] pb-4">
              <div><h2 className="font-serif text-2xl">Order #{order._id.slice(-8).toUpperCase()}</h2>
                <p className="text-sm text-[#7a6e63]">{new Date(order.createdAt ?? parseInt(order._id.slice(0, 8), 16) * 1000).toLocaleDateString()}</p></div>
              <div className="text-right"><p>{labels[order.status] ?? "Status unavailable"}</p><strong>{money(order.price)}</strong></div>
            </header>
            <ul className="divide-y divide-[#e4e2df]">
              {order.orders.map((line, i) => (
                <li key={line._id ?? i} className="flex items-center gap-4 py-4">
                  {line.images?.[0]?.url && <img loading="lazy" src={line.images[0].url} alt="" className="h-20 w-16 object-cover" />}
                  <div><p className="font-medium">{line.title}</p>
                    <p className="text-sm text-[#7a6e63]">{Object.values(line.attributes ?? {}).join(" / ")}</p>
                    <p className="text-sm">Qty {line.quantity} × {money(line.price)}</p></div>
                </li>
              ))}
            </ul>
            {order.shipping?.name && <div className="border-t border-[#e4e2df] pt-4 text-sm">
              <h3 className="mb-1 font-medium">Delivery details</h3>
              <p>{order.shipping.name}</p><p>{[order.shipping.street, order.shipping.city, order.shipping.region, order.shipping.postalCode, order.shipping.country].join(", ")}</p>
              <p>{order.shipping.email} · {order.shipping.phone}</p>
            </div>}
            {["pending", "refund_pending", "refund_requested"].includes(order.status) &&
              <button disabled={!!checking} onClick={() => check(order._id)} className="mt-4 text-sm underline">
                {checking === order._id ? "Checking…" : "Check payment status"}
              </button>}
          </article>
        ))}
      </div>
    </main>
  );
}
