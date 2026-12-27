import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const buyerId = state => state.auth.user?._id ?? state.auth.user?.id;

export const wishlistApi = createApi({
  reducerPath: "wishlistApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api/wishlist", credentials: "same-origin" }),
  tagTypes: ["Wishlist"],
  endpoints: build => ({
    getWishlist: build.query({
      query: () => "/",
      transformResponse: response => response.products,
      providesTags: (_data, _error, userId) => [{ type: "Wishlist", id: userId }],
    }),
    setSaved: build.mutation({
      query: ({ productId, saved }) => ({ url: productId, method: saved ? "PUT" : "DELETE" }),
      invalidatesTags: (_data, _error, { userId }) => [{ type: "Wishlist", id: userId }],
    }),
  }),
});

export const { useGetWishlistQuery, useSetSavedMutation } = wishlistApi;
