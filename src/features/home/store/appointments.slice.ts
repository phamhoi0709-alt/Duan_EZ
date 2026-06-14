import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { Appointment, PaginatedAppointment } from "../types/home.types";
import { fetchAppointmentTypesForExplore } from "../api/homeApi";
import { normalizePaginated } from "./normalizePaginated";

type AppointmentTypeItem = {
    id: number;
    title: string;
    imageSlug: string | null;
    fixedPrice: number;
    salePrice: number;
    description: string;
    duration: number;
    linkUrl: string;
    userName: string;
    status: number;
};

type AppointmentsState = {
    data: PaginatedAppointment<Appointment> | null;
    loading: boolean;
    error: string | null;
};

const initialState: AppointmentsState = {
    data: null,
    loading: false,
    error: null,
};

export const getAppointments = createAsyncThunk(
    "appointments/getAppointments",
    async ({ page, pageSize, userId }: { page: number; pageSize: number; userId?: number }, { rejectWithValue }) => {
        try {
            if (!userId) {
                return {
                    list: [],
                    page,
                    pageSize,
                    totalItems: 0,
                    totalPages: 0,
                } as PaginatedAppointment<Appointment>;
            }

            const data = await fetchAppointmentTypesForExplore(userId, page, pageSize);
            const payload = normalizePaginated<AppointmentTypeItem>(data, {
                page,
                pageSize,
            });

            // Transform to match Appointment type
            const transformed: PaginatedAppointment<Appointment> = {
                list: (payload?.list ?? []).map((item: AppointmentTypeItem) => ({
                    id: item.id,
                    title: item.title,
                    customerName: item.userName,
                    appointmentDate: item.linkUrl ? "Có sẵn" : "",
                    appointmentTime: null,
                    status: item.status === 1 ? "PENDING" as const : "CONFIRMED" as const,
                    notes: item.description ? item.description.replace(/<[^>]*>/g, '').substring(0, 100) : undefined,
                    coverImage: item.imageSlug ? `https://account.ezsharing.vn/user-file/?slug=${item.imageSlug}` : "",
                    price: item.salePrice > 0 ? item.salePrice : item.fixedPrice,
                    linkUrl: item.linkUrl || null,
                })),
                page: payload.page,
                pageSize: payload.pageSize,
                totalItems: payload.totalCount,
                totalPages: payload.totalPages,
            };

            return transformed;
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Fetch appointments failed";
            return rejectWithValue(msg);
        }
    }
);

const appointmentsSlice = createSlice({
    name: "appointments",
    initialState,
    reducers: {
        clearAppointments(state) {
            state.data = null;
            state.loading = false;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getAppointments.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getAppointments.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getAppointments.rejected, (state, action) => {
                state.loading = false;
                state.error = (action.payload as string) || "Unknown error";
            });
    },
});

export const { clearAppointments } = appointmentsSlice.actions;
export default appointmentsSlice.reducer;
