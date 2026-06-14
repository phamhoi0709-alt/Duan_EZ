import axios from "axios";
import { http } from "../../../shared/services/api/client";
import type { ApiResponse } from "../../../shared/types/types.pagination";
import type { Booking, BookingListParams } from "../types/orders.types";

const publicHttp = axios.create({
  baseURL: "https://account.ezsharing.vn",
  timeout: 15000,
});

export interface CourseDetailResponse {
  code: number;
  message: string;
  payload: {
    id: number;
    userFullName: string;
    userAvatarSlug: string;
    userId: number;
    totalStudents: number;
    title: string;
    description: string;
    categoryIds: number[];
    categoryNames: string;
    thumbnailFile: string;
    coverFile: string;
    strikethroughPrice: number;
    price: number;
    community: boolean;
    allowComment: boolean;
    sequentialVideo: boolean;
    classify: number;
    status: number;
    active: boolean;
    bookmark: number;
    rateValue: number;
    totalReviews: number;
    createdTime: string;
    updatedTime: string;
  };
}

export interface AppointmentType {
  id: number;
  title: string;
  orderCount: number;
  fixedPrice: number;
  salePrice: number;
  priceType: string;
  imageSlug: string | null;
  description: string;
  duration: number;
  linkUrl: string;
  status: number;
  addedBy: number;
  addedTime: string;
  userName: string;
}

export interface AppointmentTypeResponse {
  code: number;
  message: string;
  payload: {
    page: number;
    pageSize: number;
    totalCount: number;
    list: AppointmentType[];
  };
}

type AppointmentOrderItem = {
  id: number;
  appointmentId?: number | null;
  appointmentTitle?: string | null;
  appointmentImage?: string | null;
  price?: number | null;
  totalPrice?: number | null;
  status?: number | null;
  createdTime?: string | null;
  authorName?: string | null;
};

type AppointmentOrderResponse = {
  page: number;
  pageSize: number;
  totalCount: number;
  list: AppointmentOrderItem[];
};

export async function fetchCourseDetail(
  courseId: number
): Promise<CourseDetailResponse["payload"]> {
  const res = await http.get<CourseDetailResponse>(
    `/api/academy/public/course/details?id=${courseId}`
  );
  return res.data.payload;
}

export async function fetchAppointmentTypes(
  userId: number,
  page: number = 1,
  pageSize: number = 6
): Promise<{
  items: Booking[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}> {
  try {
    const res = await publicHttp.post<AppointmentTypeResponse>(
      `/api/appointment/public/paginated/${userId}`,
      {
        page,
        pageSize,
        orderBy: "id",
        orderDir: "DESC",
        filterCriterias: [],
      }
    );

    const payload = res.data.payload;
    if (!payload) {
      return { items: [], total: 0, page, pageSize, hasMore: false };
    }

    const items: Booking[] = payload.list.map((item) => ({
      id: item.id,
      courseId: 0,
      courseTitle: item.title,
      courseThumbnail: item.imageSlug
        ? `https://account.ezsharing.vn/user-file/?slug=${item.imageSlug}`
        : "",
      bookingDate: item.addedTime,
      status: item.status === 1 ? "pending" as const : "confirmed" as const,
      totalPrice: item.salePrice > 0 ? item.salePrice : item.fixedPrice,
      paymentMethod: "cash" as const,
      note: item.linkUrl || undefined,
    }));

    return {
      items,
      total: payload.totalCount,
      page: payload.page,
      pageSize: payload.pageSize,
      hasMore: payload.page * payload.pageSize < payload.totalCount,
    };
  } catch (error) {
    console.error("Error fetching appointment types:", error);
    return { items: [], total: 0, page, pageSize, hasMore: false };
  }
}

export async function fetchBookings(params: BookingListParams): Promise<{
  items: Booking[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}> {
  const statusValue = statusToApiValue(params.status);
  const filterCriterias =
    statusValue === null
      ? []
      : [
          {
            criteria: "ab.status",
            value: statusValue,
            type: 1,
            method: 0,
          },
        ];

  const res = await http.post<ApiResponse<AppointmentOrderResponse>>(
    "/api/appointment/book/paginated/my-order",
    {
      page: params.page,
      pageSize: params.pageSize,
      orderBy: "ab.created_time",
      orderDir: "DESC",
      filterCriterias,
    }
  );

  const payload = res.data.payload;
  const items = (payload?.list ?? []).map(mapAppointmentOrderToBooking);

  return {
    items,
    total: payload?.totalCount ?? 0,
    page: payload?.page ?? params.page,
    pageSize: payload?.pageSize ?? params.pageSize,
    hasMore:
      (payload?.page ?? params.page) * (payload?.pageSize ?? params.pageSize) <
      (payload?.totalCount ?? 0),
  };
}

export async function cancelBooking(bookingId: number): Promise<void> {
  const attempts = [
    () => http.post(`/api/appointment/book/cancel/${bookingId}`),
    () => http.post("/api/appointment/book/cancel", { id: bookingId }),
    () => http.put(`/api/appointment/book/cancel/${bookingId}`),
    () => http.patch(`/api/appointment/book/${bookingId}/cancel`),
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    try {
      await attempt();
      return;
    } catch (error: any) {
      lastError = error;
      const status = error?.response?.status;
      if (status && ![400, 404, 405].includes(status)) {
        throw error;
      }
    }
  }

  throw lastError;
}

function statusToApiValue(status?: Booking["status"]) {
  switch (status) {
    case "pending":
      return 1;
    case "confirmed":
      return 2;
    case "cancelled":
      return 3;
    case "completed":
      return 4;
    default:
      return null;
  }
}

function statusFromApiValue(status?: number | null): Booking["status"] {
  switch (status) {
    case 1:
      return "pending";
    case 2:
      return "confirmed";
    case 3:
      return "cancelled";
    case 4:
      return "completed";
    default:
      return "pending";
  }
}

function mapAppointmentOrderToBooking(item: AppointmentOrderItem): Booking {
  return {
    id: item.id,
    courseId: item.appointmentId ?? 0,
    courseTitle: item.appointmentTitle || "Đặt lịch",
    courseThumbnail: item.appointmentImage
      ? `https://account.ezsharing.vn/user-file/?slug=${item.appointmentImage}`
      : "",
    bookingDate: item.createdTime ?? "",
    status: statusFromApiValue(item.status),
    totalPrice: item.totalPrice ?? item.price ?? 0,
    paymentMethod: "cash",
    note: item.authorName || undefined,
  };
}
