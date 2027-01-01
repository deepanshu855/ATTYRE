import { useCallback } from "react";
import { setCart } from "../state/cart.slice";
import {
  addItemToCart,
  getCart,
  incrementQuantity,
  decrementQuantity,
  deleteItemInCart,
} from "../services/cart.api";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { notifyRequestError } from "../../shared/notifyRequestError";

export const useCart = () => {
  const dispatch = useDispatch();

  const handleAddItemToCart = async ({ productId, variantId }) => {
    try {
      const data = await addItemToCart({ productId, variantId });
      toast.success("Added to your cart.");
      return data.cart;
    } catch (error) {
      notifyRequestError(error, "We couldn't add this item to your cart.");
      return null;
    }
  };

  const handleGetCart = useCallback(async (signal) => {
    const data = await getCart(signal);
    dispatch(setCart(data.cart || []));
    return data.cart;
  }, [dispatch]);

  const handleIncrementItemQuantity = async ({ productId, variantId }) => {
    const data = await incrementQuantity({ productId, variantId });
    await handleGetCart();
    return data;
  };

  const handleDecrementItemQuantity = async ({ productId, variantId }) => {
    const data = await decrementQuantity({ productId, variantId });
    await handleGetCart();
    return data;
  };

  const handleDeleteItemInCart = async ({ productId, variantId }) => {
    try {
      const data = await deleteItemInCart({ productId, variantId });
      await handleGetCart();
      toast.success("Removed from your cart.");
      return data;
    } catch (error) {
      notifyRequestError(error, "We couldn't remove this item from your cart.");
      throw error;
    }
  };

  return {
    handleAddItemToCart,
    handleGetCart,
    handleIncrementItemQuantity,
    handleDecrementItemQuantity,
    handleDeleteItemInCart,
  };
};
