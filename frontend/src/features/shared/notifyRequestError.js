import { toast } from "react-toastify";

export function notifyRequestError(error, fallback) {
  const { status, data } = error.response ?? error;
  const detail = data?.errors?.[0]?.msg ?? data?.message;
  const hasClientMessage = status >= 400 && status < 500 && typeof detail === "string" && detail.trim();
  toast.error(hasClientMessage ? detail : fallback);
}
