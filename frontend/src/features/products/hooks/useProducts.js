import { useCallback } from "react";
import {
  addProductVariant,
  createProduct,
  deleteProduct,
  deleteVariant,
  getAllProducts,
  getProductDetails,
  getSellerProducts,
  productRecommendation,
} from "../services/product.api.js";
import {
  setSellerProducts,
  setProducts,
  setProduct,
  setDeleteProduct,
} from "../state/product.slice.js";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { notifyRequestError } from "../../shared/notifyRequestError";

export const useProducts = () => {
  const dispatch = useDispatch();

  const handleCreateProduct = async (formData) => {
    try {
      const data = await createProduct(formData);
      toast.success("Product added to your collection.");
      return data.product;
    } catch (error) {
      notifyRequestError(error, "We couldn't add this product to your collection.");
      throw error;
    }
  };

  const handleGetSellerProducts = useCallback(async (signal) => {
    const data = await getSellerProducts(signal);
    dispatch(setSellerProducts(data.products));
    return data.products;
  }, [dispatch]);

  const handleGetAllProducts = async (search, sort, page, limit) => {
    const data = await getAllProducts(search, sort, page, limit);
    const products = data.searchProducts || data.products || [];
    dispatch(setProducts(products));
    return data;
  };

  const handleGetProductDetails = useCallback(async (productId, signal) => {
    const data = await getProductDetails(productId, signal);
    dispatch(setProduct(data.product));
    return data.product;
  }, [dispatch]);

  const handleAddVariant = async (productId, formData) => {
    try {
      const data = await addProductVariant(productId, formData);
      dispatch(setProduct(data.product));
      toast.success("Variant added.");
      return data.product;
    } catch (error) {
      notifyRequestError(error, "We couldn't add this variant.");
      throw error;
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      const data = await deleteProduct(productId);
      dispatch(setDeleteProduct(productId));
      toast.success("Product removed from your collection.");
      return data;
    } catch (error) {
      notifyRequestError(error, "We couldn't remove this product.");
      throw error;
    }
  };

  const handleDeleteVariant= async (productId, variantId)=> {
    try {
      const data= await deleteVariant(productId, variantId);
      toast.success("Variant removed.");
      return data
    } catch (error) {
      notifyRequestError(error, "We couldn't remove this variant.");
      throw error;
    }
  }

  const handleProductRecommendations=async (productId) => {
    const data=await productRecommendation(productId)
    return data.products
  }

  return {
    handleCreateProduct,
    handleGetSellerProducts,
    handleGetAllProducts,
    handleGetProductDetails,
    handleAddVariant,
    handleDeleteProduct,
    handleDeleteVariant,
    handleProductRecommendations
  };
};
