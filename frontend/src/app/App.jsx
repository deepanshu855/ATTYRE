import "./App.css";
import { RouterProvider } from "react-router-dom";
import { router } from "./app.routes";
import { useEffect } from "react";
import { useAuth } from "../features/auth/hooks/useAuth";

function App() {
  const { handleGetMe } = useAuth();

  useEffect(() => {
    const session = handleGetMe();
    const screen = document.getElementById("launch-screen");
    if (!screen) return;
    const root = document.getElementById("root");
    const elapsed = performance.now() - Number(screen.dataset.started);
    let current = true;
    let timer;
    let fade;
    const minimum = new Promise(resolve => { timer = setTimeout(resolve, Math.max(0, 950 - elapsed)); });
    Promise.all([minimum, session]).then(async () => {
      if (!current) return;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        fade = screen.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" });
        await fade.finished.catch(() => {});
      }
      if (!current) return;
      screen.remove();
      root.inert = false;
      root.removeAttribute("aria-busy");
    });
    return () => { current = false; clearTimeout(timer); fade?.cancel(); };
  }, [handleGetMe]);

  return <RouterProvider router={router} />;
}

export default App;
