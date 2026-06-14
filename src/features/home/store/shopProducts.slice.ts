import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { ShopProduct, PaginatedShopProduct } from "../types/home.types";
import { fetchShopProducts } from "../api/homeApi";
import { normalizePaginated } from "./normalizePaginated";

type ShopProductsState = {
    data: PaginatedShopProduct<ShopProduct> | null;
    loading: boolean;
    error: string | null;
};

const initialState: ShopProductsState = {
    data: null,
    loading: false,
    error: null,
};

export const getShopProducts = createAsyncThunk(
    "shopProducts/getShopProducts",
    async ({ page, pageSize, userId }: { page: number; pageSize: number; userId: number }, { rejectWithValue }) => {
        try {
            const data = await fetchShopProducts(page, pageSize, userId);
            return normalizePaginated<ShopProduct>(data, {
                page,
                pageSize,
            }) as PaginatedShopProduct<ShopProduct>;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch shop products failed";
            return rejectWithValue(msg);
        }
    }
);

const shopProductsSlice = createSlice({
    name: "shopProducts",
    initialState,
    reducers: {
        clearShopProducts(state) {
            state.data = null;
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getShopProducts.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getShopProducts.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getShopProducts.rejected, (state, action) => {
                state.loading = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const { clearShopProducts } = shopProductsSlice.actions;
export default shopProductsSlice.reducer;
