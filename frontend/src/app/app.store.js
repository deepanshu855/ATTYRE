import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/auth.slice.js";
import productsReducer from "../features/products/state/product.slice.js";
import { wishlistApi } from "../features/wishlist/wishlist.api";
import cartReducer from "../features/cart/state/cart.slice.js";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    product: productsReducer,
    cart: cartReducer,
    [wishlistApi.reducerPath]: wishlistApi.reducer,
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware().concat(wishlistApi.middleware),
});
