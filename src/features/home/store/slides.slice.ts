import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchPublicSlides } from "../api/homeApi";
import type { SlideItem } from "../types/home.types";

type SlidesState = {
    data: SlideItem[];
    loading: boolean;
    error: string | null;
};

const initialState: SlidesState = {
    data: [],
    loading: false,
    error: null,
};

export const getPublicSlides = createAsyncThunk<
    SlideItem[],
    void,
    { rejectValue: string }
>(
    "slides/getPublicSlides",
    async (_, { rejectWithValue }) => {
        try {
            const data = await fetchPublicSlides();
            const payload = (Array.isArray(data?.payload) ? data.payload : []) as SlideItem[];

            const sorted = payload
                .filter((item) => item.active && !!item.imageSlug)
                .sort((a, b) => a.displayOrder - b.displayOrder);

            return sorted;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch public slides failed";
            return rejectWithValue(msg);
        }
    }
);

const slidesSlice = createSlice({
    name: "slides",
    initialState,
    reducers: {
        clearSlides(state) {
            state.data = [];
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getPublicSlides.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getPublicSlides.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getPublicSlides.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Unknown error";
            });
    },
});

export const { clearSlides } = slidesSlice.actions;
export default slidesSlice.reducer;