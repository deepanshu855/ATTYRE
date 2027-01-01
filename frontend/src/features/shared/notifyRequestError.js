import { toast } from "react-toastify";

export function notifyRequestError(error, fallback) {
  const status = error?.response?.status ?? error?.status;
  toast.error(status === 401 ? "Your session has expired. Please sign in again." : fallback);
}
