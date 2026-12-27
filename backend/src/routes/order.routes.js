import { Router } from "express";
import { authenticateUser } from "../middlewares/auth.middleware.js";
import { listOrders, checkPayment } from "../controllers/order.controller.js";

const orderRouter = Router();
orderRouter.use(authenticateUser);
orderRouter.get("/", listOrders);
orderRouter.post("/:id/check-payment", checkPayment);
export default orderRouter;
