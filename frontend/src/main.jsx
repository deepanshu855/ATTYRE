import { MotionConfig } from "framer-motion";
import { createRoot } from "react-dom/client";
import App from "../src/app/App";
import { Provider } from "react-redux";
import { store } from "./app/app.store";
import { Slide, ToastContainer } from "react-toastify";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <MotionConfig reducedMotion="user"><App /></MotionConfig>
    <ToastContainer className="attyre-notifications" toastClassName="attyre-toast" transition={Slide} />
  </Provider>,
);
