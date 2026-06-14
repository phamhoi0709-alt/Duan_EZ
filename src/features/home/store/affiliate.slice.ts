import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchPublicAffiliate } from "../api/homeApi";
import { Affiliate, PaginatedAffiliate, PublicAffiliateBody } from "../types/home.types";
import { normalizePaginated } from "./normalizePaginated";

type CoursesState = {
    data: PaginatedAffiliate<Affiliate> | null;
    loading: boolean;
    error: string | null;
};

const initialState: CoursesState = {
    data: null,
    loading: false,
    error: null,
};

export const getPublicAffiliate = createAsyncThunk(
    "courses/getPublicAffiliate",
    async (input: PublicAffiliateBody, { rejectWithValue }) => {
        try {
            const data = await fetchPublicAffiliate(input);
            return normalizePaginated<Affiliate>(data, {
                page: input.page,
                pageSize: input.pageSize,
            }) as PaginatedAffiliate<Affiliate>;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch public affiliate failed";
            return rejectWithValue(msg);
        }
    }
);

const affiliateSlice = createSlice({
    name: "affiliate",
    initialState,
    reducers: {
        clearAffiliate(state) {
            state.data = null;
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getPublicAffiliate.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getPublicAffiliate.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getPublicAffiliate.rejected, (state, action) => {
                state.loading = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const { clearAffiliate } = affiliateSlice.actions;
export default affiliateSlice.reducer;
