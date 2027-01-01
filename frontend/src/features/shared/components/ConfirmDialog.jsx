import { useEffect, useRef, useState } from "react";

export default function ConfirmDialog({title,children,onClose,onConfirm}) {
  const ref = useRef(null);
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try { await onConfirm(); onClose(); }
    catch { setBusy(false); } // The mutation displays its own error notification.
  }
  return <dialog ref={ref} className="zoom-dialog max-w-sm" aria-labelledby="confirm-title" onCancel={e => {e.preventDefault(); if (!busy) onClose();}}>
    <div className="p-5"><h2 id="confirm-title" className="font-serif text-3xl">{title}</h2>
      <p className="my-5 text-sm">{children}</p>
      <div className="flex gap-2"><button autoFocus className="secondary-action" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="dark-action" disabled={busy} onClick={confirm}>{busy ? "Deleting…" : "Delete"}</button></div>
    </div>
  </dialog>;
}
