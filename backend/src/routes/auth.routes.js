import { Router } from "express";
import {
  loginValidator,
  registerValidator,
} from "../validators/auth.validator.js";
import {
  loginController,
  registerController,
  googleAuthCallbackController,
  getMeController,
  logoutControler,
} from "../controllers/auth.controller.js";
import passport from "passport";
import { randomBytes } from "node:crypto";
import { config } from "../config/config.js";
import { cookieOptions } from "../config/cookies.js";
import { authenticateUser } from "../middlewares/auth.middleware.js";

const authRouter = Router();

authRouter.post("/register", registerValidator, registerController);
authRouter.post("/login", loginValidator, loginController);
authRouter.get("/get-me", authenticateUser, getMeController);
authRouter.get("/logout", logoutControler);

const stateCookie = cookieOptions.secure ? "__Host-attyre_google_state" : "attyre_google_state";
const loginFailure = config.APP_ORIGIN + "/login?google=failed";

authRouter.get("/google", (req, res, next) => {
  const state = randomBytes(32).toString("hex");
  res.cookie(stateCookie, state, { ...cookieOptions, maxAge: 10 * 60 * 1000 });
  passport.authenticate("google", { scope: ["profile", "email"], state })(req, res, next);
});
authRouter.get(
  "/google/callback",
  (req, res, next) => {
    const expectedState = req.cookies[stateCookie];
    res.clearCookie(stateCookie, cookieOptions);
    if (typeof expectedState !== "string" || req.query.state !== expectedState || !req.query.code) {
      return res.redirect(loginFailure);
    }
    next();
  },
  (req, res, next) => {
    passport.authenticate("google", { session: false }, (error, profile) => {
      if (error || !profile) return res.redirect(loginFailure);
      req.user = profile;
      next();
    })(req, res, next);
  },
  googleAuthCallbackController,
);

export default authRouter;
