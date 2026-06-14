import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { Course, PaginatedCourse, PublicCoursesBody } from "../types/home.types";
import { fetchPublicCourses } from "../api/homeApi";
import { normalizePaginated } from "./normalizePaginated";
;

type CoursesState = {
    data: PaginatedCourse<Course> | null;
    loading: boolean;
    error: string | null;
};

const initialState: CoursesState = {
    data: null,
    loading: false,
    error: null,
};

export const getPublicCourses = createAsyncThunk(
    "courses/getPublicCourses",
    async (input: Omit<PublicCoursesBody, "accountId">, { rejectWithValue }) => {
        try {
            const data = await fetchPublicCourses(input);
            return normalizePaginated<Course>(data, {
                page: input.page,
                pageSize: input.pageSize,
            }) as PaginatedCourse<Course>;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch public courses failed";
            return rejectWithValue(msg);
        }
    }
);

const coursesSlice = createSlice({
    name: "courses",
    initialState,
    reducers: {
        clearCourses(state) {
            state.data = null;
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getPublicCourses.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getPublicCourses.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getPublicCourses.rejected, (state, action) => {
                state.loading = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const { clearCourses } = coursesSlice.actions;
export default coursesSlice.reducer;
