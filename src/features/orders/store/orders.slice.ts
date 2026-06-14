import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { Booking, BookingListParams, CourseDetail } from "../types/orders.types";
import { fetchCourseDetail, fetchBookings } from "../api/orders.api";

interface BookingListResponse {
  items: Booking[];
  total: number;
  hasMore: boolean;
}

interface OrderState {
  // Course Detail
  courseDetail: CourseDetail | null;
  courseLoading: boolean;
  courseError: string | null;

  // Booking List
  bookings: Booking[];
  bookingLoading: boolean;
  bookingPage: number;
  bookingTotal: number;
  bookingHasMore: boolean;
  bookingStatusFilter: Booking["status"] | null;
}

const initialState: OrderState = {
  courseDetail: null,
  courseLoading: false,
  courseError: null,

  bookings: [],
  bookingLoading: false,
  bookingPage: 1,
  bookingTotal: 0,
  bookingHasMore: false,
  bookingStatusFilter: null,
};

// Course Detail Thunks
export const getCourseDetail = createAsyncThunk(
  "orders/getCourseDetail",
  async (courseId: number) => {
    const data = await fetchCourseDetail(courseId);
    return data;
  }
);

// Booking List Thunks
export const getBookingList = createAsyncThunk(
  "orders/getBookingList",
  async (params: BookingListParams) => {
    const result = await fetchBookings(params);
    return result as BookingListResponse;
  }
);

const ordersSlice = createSlice({
  name: "orders",
  initialState,
  reducers: {
    setBookingStatusFilter: (state, action: PayloadAction<Booking["status"] | null>) => {
      state.bookingStatusFilter = action.payload;
    },
    resetBookingList: (state) => {
      state.bookings = [];
      state.bookingPage = 1;
      state.bookingHasMore = false;
    },
    resetCourseDetail: (state) => {
      state.courseDetail = null;
      state.courseError = null;
    },
  },
  extraReducers: (builder) => {
    // Course Detail
    builder
      .addCase(getCourseDetail.pending, (state) => {
        state.courseLoading = true;
        state.courseError = null;
      })
      .addCase(getCourseDetail.fulfilled, (state, action) => {
        state.courseLoading = false;
        state.courseDetail = action.payload;
      })
      .addCase(getCourseDetail.rejected, (state, action) => {
        state.courseLoading = false;
        state.courseError = action.error.message || "Lỗi khi tải thông tin khóa học";
      });

    // Booking List
    builder
      .addCase(getBookingList.pending, (state) => {
        state.bookingLoading = true;
      })
      .addCase(getBookingList.fulfilled, (state, action) => {
        state.bookingLoading = false;
        state.bookings = action.payload.items;
        state.bookingTotal = action.payload.total;
        state.bookingHasMore = action.payload.hasMore;
        state.bookingPage = 1;
      })
      .addCase(getBookingList.rejected, (state) => {
        state.bookingLoading = false;
      });
  },
});

export const { setBookingStatusFilter, resetBookingList, resetCourseDetail } = ordersSlice.actions;
export default ordersSlice.reducer;
