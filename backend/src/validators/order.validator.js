import { body } from "express-validator";
import { validateRequest } from "./cart.validator.js";

const textField = (name, max) => body("shipping." + name).isString().bail().trim().isLength({ min: 1, max });

export const validateShipping = [
  textField("name", 120),
  textField("email", 254).isEmail(),
  textField("phone", 30).matches(/^\+?[\d ()-]+$/).custom(value => /^\d{7,15}$/.test(value.replace(/\D/g, ""))),
  textField("street", 250),
  textField("city", 100),
  textField("region", 100),
  textField("postalCode", 20),
  textField("country", 100),
  validateRequest,
];
