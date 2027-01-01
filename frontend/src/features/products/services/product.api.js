import axios from "axios";

const instance = axios.create({
  baseURL: "/api/products",
  withCredentials: true,
});

export const createProduct = async (formData) => {
  const response = await instance.post("/", formData);
  return response.data;
};

export const getSellerProducts = async (signal) => {
  const response = await instance.get("/seller", {signal});
  return response.data;
};

export const getAllProducts = async (search, sort, page, limit, signal) => {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (sort && sort !== "relevance") params.append("sort", sort);
  if (page) params.append("page", page);
  if (limit) params.append("limit", limit);
  
  const queryString = params.toString();
  const response = await instance.get(queryString ? `/?${queryString}` : "/", { signal });
  const data = response.data;
  const products = data?.products ?? data?.searchProducts;
  if (!Array.isArray(products)) throw new Error("Invalid collection response");
  return { ...data, products };
};

export const getProductDetails = async (productId, signal) => {
  const response = await instance.get(`/${productId}`, { signal });
  if (!response.data?.product?._id) throw new Error("Invalid product response");
  return response.data;
};

export const addProductVariant = async (productId, formData) => {
  const response = await instance.post(`/${productId}/variants`, formData);
  return response.data;
};

export const deleteProduct= async (productId)=> {
  const response=await instance.delete(`/delete/${productId}`);
  return response.data;
}

export const updateProductDetails= async(productId, {title, description, priceAmount, priceCurrency})=> {
  const response=await instance.patch(`/update/${productId}`, {title, description, priceAmount, priceCurrency});
  return response.data;
}

export const deleteVariant= async(productId, variantId)=> {
  const response=await instance.delete(`/delete/${productId}/${variantId}`);
  return response.data;
}

export const productRecommendation=async(productId, signal)=>{
  const response= await instance.get(`/${productId}/recommendations`, { signal });
  return response.data;
}