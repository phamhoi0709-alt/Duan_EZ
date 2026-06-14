import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { Community, PaginatedCommunity } from "../types/home.types";
import { fetchCommunity } from "../api/homeApi";
import { normalizePaginated } from "./normalizePaginated";

type CommunityState = {
    data: PaginatedCommunity<Community> | null;
    loading: boolean;
    error: string | null;
};

const initialState: CommunityState = {
    data: null,
    loading: false,
    error: null,
};

export const getCommunity = createAsyncThunk(
    "community/getCommunity",
    async ({ accountId, page, pageSize }: { accountId: number; page: number; pageSize: number }, { rejectWithValue }) => {
        try {
            const data = await fetchCommunity(accountId, page, pageSize);
            return normalizePaginated<Community>(data, {
                page,
                pageSize,
            }) as PaginatedCommunity<Community>;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch community failed";
            return rejectWithValue(msg);
        }
    }
);

const communitySlice = createSlice({
    name: "community",
    initialState,
    reducers: {
        clearCommunity(state) {
            state.data = null;
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getCommunity.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getCommunity.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getCommunity.rejected, (state, action) => {
                state.loading = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const { clearCommunity } = communitySlice.actions;
export default communitySlice.reducer;
