import userModel from "../models/user.model.js";
import { config } from "../config/config.js";
import { cookieOptions } from "../config/cookies.js";
import jwt from "jsonwebtoken";

function setSessionCookie(res, user) {
  const token = jwt.sign({ id: user._id }, config.JWT_SECRET, {
    expiresIn: "3d",
  });
  res.cookie("token", token, { ...cookieOptions, maxAge: 3 * 24 * 60 * 60 * 1000 });
}

export const sendTokenResponse = (res, user, message) => {
  setSessionCookie(res, user);

  res.status(201).json({
    success: true,
    message,
    user: {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      contact: user.contact,
      role: user.role,
    },
  });
};

export const registerController = async (req, res, next) => {
  const { email, contact, password, fullname, isSeller } = req.body;

  const userExists = await userModel.findOne({
    $or: [{ email }, { contact }],
  });

  if (userExists) {
    const error = new Error("User already exists");
    error.status = 400;
    return next(error);
  }

  try {
    const newUser = await userModel.create({
      email,
      contact,
      password,
      fullName: fullname,
      role: isSeller ? "seller" : "buyer",
    });

    await sendTokenResponse(res, newUser, "User registered successfully");
  } catch (error) {
    next(error);
  }
};

export const loginController = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const user = await userModel.findOne({ email });

    if (!user?.password) {
      const error = new Error("Invalid email or password");
      error.status = 401;
      return next(error);
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      const error = new Error("Invalid email or password");
      error.status = 401;
      return next(error);
    }

    await sendTokenResponse(res, user, "User logged in successfully");
  } catch (error) {
    next(error);
  }
};

export const googleAuthCallbackController = async (req, res) => {
  const { id, emails, displayName } = req.user;
  const email = emails?.find(entry => entry.verified === true)?.value?.trim().toLowerCase();
  if (!id || !email) {
    return res.redirect(config.APP_ORIGIN + "/login?google=failed");
  }

  let user = await userModel.findOne({ googleId: id });
  if (!user) {
    try {
      user = await userModel.findOneAndUpdate(
        { email, $or: [{ googleId: null }, { googleId: id }] },
        { $set: { googleId: id }, $setOnInsert: { email, fullName: displayName || email, role: "buyer" } },
        { upsert: true, returnDocument: "after", runValidators: true },
      );
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.email) throw error;
      user = await userModel.findOne({ email, googleId: id });
      if (!user) return res.redirect(config.APP_ORIGIN + "/login?google=failed");
    }
  }

  setSessionCookie(res, user);
  res.redirect(config.APP_ORIGIN + "/");
};

export const getMeController= async (req, res, next)=>{
  const userId = req.user.id;

  const user= await userModel.findById(userId).select("-password");

  if(!user){
    const error= new Error("User not found");
    error.status=404;
    return next(error);
  }

  sendTokenResponse(res, user, "User fetched successfully");
}

export const logoutControler= async(req, res,next)=>{
  res.clearCookie("token", cookieOptions);

  res.status(200).json({
    success: true,
    message: "Logot successfully"
  })
}
