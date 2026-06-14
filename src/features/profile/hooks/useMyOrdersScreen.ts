import * as React from "react";
import { Alert } from "react-native";

import {
    getMyAppointmentOrders,
    getMyCourseOrders,
    getMyProductOrders,
} from "../api/myOrdersApi";
import type {
    AppointmentOrderItem,
    CourseOrderItem,
    ListState,
    OrderTabItem,
    OrderTabKey,
    ProductOrderItem,
} from "../types/myOrders.types";

const PAGE_SIZE = 6;

const TABS: OrderTabItem[] = [
    { key: "course", label: "Khóa học" },
    { key: "appointment", label: "Đặt lịch" },
    { key: "product", label: "Sản phẩm" },
];

function createInitialListState<T>(): ListState<T> {
    return {
        page: 1,
        pageSize: PAGE_SIZE,
        totalCount: 0,
        items: [],
        loading: false,
        refreshing: false,
        loadingMore: false,
        loaded: false,
    };
}

export function formatMoney(value?: number | null) {
    if (value === null || value === undefined) return "-";
    try {
        return new Intl.NumberFormat("vi-VN").format(value) + "đ";
    } catch {
        return `${value}đ`;
    }
}

export function formatDateTime(value?: string | null) {
    if (!value) return "-";

    const date = new Date(String(value).replace(" ", "T"));
    if (Number.isNaN(date.getTime())) return value;

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, "0");
    const mi = String(date.getMinutes()).padStart(2, "0");

    return `${hh}:${mi} ${dd}/${mm}/${yyyy}`;
}

export function getCoursePaymentStatusText(value?: number | null) {
    switch (value) {
        case 1:
            return "Đã thanh toán";
        case 2:
            return "Chờ xử lý";
        case 3:
            return "Đã huỷ";
        default:
            return value == null ? "-" : `Trạng thái ${value}`;
    }
}

export function getAppointmentStatusText(value?: number | null) {
    switch (value) {
        case 1:
            return "Chờ xác nhận";
        case 2:
            return "Đã xác nhận";
        case 3:
            return "Đã huỷ";
        case 4:
            return "Hoàn thành";
        default:
            return value == null ? "-" : `Trạng thái ${value}`;
    }
}

export function getProductStatusText(value?: string | null) {
    switch ((value || "").toUpperCase()) {
        case "COMPLETED":
            return "Hoàn thành";
        case "PENDING":
            return "Đang xử lý";
        case "CANCELED":
            return "Đã huỷ";
        default:
            return value || "-";
    }
}

export function useMyOrdersScreen() {
    const [activeTab, setActiveTab] = React.useState<OrderTabKey>("course");

    const [courseState, setCourseState] =
        React.useState<ListState<CourseOrderItem>>(createInitialListState());
    const [appointmentState, setAppointmentState] =
        React.useState<ListState<AppointmentOrderItem>>(createInitialListState());
    const [productState, setProductState] =
        React.useState<ListState<ProductOrderItem>>(createInitialListState());

    const loadCourses = React.useCallback(
        async (mode: "initial" | "refresh" | "more" = "initial") => {
            const currentPage =
                mode === "more" ? courseState.page + 1 : 1;

            try {
                setCourseState((prev) => ({
                    ...prev,
                    loading: mode === "initial",
                    refreshing: mode === "refresh",
                    loadingMore: mode === "more",
                }));

                const payload = await getMyCourseOrders({
                    page: currentPage,
                    pageSize: courseState.pageSize,
                    orderBy: "course_order.id",
                    orderDir: "DESC",
                    filterCriterias: [],
                });

                setCourseState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                    loadingMore: false,
                    loaded: true,
                    page: payload.page,
                    pageSize: payload.pageSize,
                    totalCount: payload.totalCount,
                    items:
                        mode === "more"
                            ? [...prev.items, ...(payload.list ?? [])]
                            : payload.list ?? [],
                }));
            } catch (error: any) {
                setCourseState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                    loadingMore: false,
                }));

                Alert.alert(
                    "Không thể tải đơn khóa học",
                    error?.message || "Đã xảy ra lỗi."
                );
            }
        },
        [courseState.page, courseState.pageSize]
    );

    const loadAppointments = React.useCallback(
        async (mode: "initial" | "refresh" | "more" = "initial") => {
            const currentPage =
                mode === "more" ? appointmentState.page + 1 : 1;

            try {
                setAppointmentState((prev) => ({
                    ...prev,
                    loading: mode === "initial",
                    refreshing: mode === "refresh",
                    loadingMore: mode === "more",
                }));

                const payload = await getMyAppointmentOrders({
                    page: currentPage,
                    pageSize: appointmentState.pageSize,
                    orderBy: "ab.created_time",
                    orderDir: "DESC",
                    filterCriterias: [],
                });

                setAppointmentState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                    loadingMore: false,
                    loaded: true,
                    page: payload.page,
                    pageSize: payload.pageSize,
                    totalCount: payload.totalCount,
                    items:
                        mode === "more"
                            ? [...prev.items, ...(payload.list ?? [])]
                            : payload.list ?? [],
                }));
            } catch (error: any) {
                setAppointmentState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                    loadingMore: false,
                }));

                Alert.alert(
                    "Không thể tải đơn đặt lịch",
                    error?.message || "Đã xảy ra lỗi."
                );
            }
        },
        [appointmentState.page, appointmentState.pageSize]
    );

    const loadProducts = React.useCallback(
        async (mode: "initial" | "refresh" | "more" = "initial") => {
            const currentPage =
                mode === "more" ? productState.page + 1 : 1;

            try {
                setProductState((prev) => ({
                    ...prev,
                    loading: mode === "initial",
                    refreshing: mode === "refresh",
                    loadingMore: mode === "more",
                }));

                const payload = await getMyProductOrders({
                    page: currentPage,
                    pageSize: productState.pageSize,
                    orderBy: "o.created_time",
                    orderDir: "asc",
                });

                setProductState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                    loadingMore: false,
                    loaded: true,
                    page: payload.page,
                    pageSize: payload.pageSize,
                    totalCount: payload.totalCount,
                    items:
                        mode === "more"
                            ? [...prev.items, ...(payload.list ?? [])]
                            : payload.list ?? [],
                }));
            } catch (error: any) {
                setProductState((prev) => ({
                    ...prev,
                    loading: false,
                    refreshing: false,
                    loadingMore: false,
                }));

                Alert.alert(
                    "Không thể tải đơn sản phẩm",
                    error?.message || "Đã xảy ra lỗi."
                );
            }
        },
        [productState.page, productState.pageSize]
    );

    React.useEffect(() => {
        if (activeTab === "course" && !courseState.loaded) {
            void loadCourses("initial");
        }
        if (activeTab === "appointment" && !appointmentState.loaded) {
            void loadAppointments("initial");
        }
        if (activeTab === "product" && !productState.loaded) {
            void loadProducts("initial");
        }
    }, [
        activeTab,
        appointmentState.loaded,
        courseState.loaded,
        loadAppointments,
        loadCourses,
        loadProducts,
        productState.loaded,
    ]);

    const currentState =
        activeTab === "course"
            ? courseState
            : activeTab === "appointment"
                ? appointmentState
                : productState;

    const hasMore = currentState.items.length < currentState.totalCount;

    const refresh = React.useCallback(async () => {
        if (activeTab === "course") return loadCourses("refresh");
        if (activeTab === "appointment") return loadAppointments("refresh");
        return loadProducts("refresh");
    }, [activeTab, loadAppointments, loadCourses, loadProducts]);

    const loadMore = React.useCallback(async () => {
        if (!hasMore) return;
        if (currentState.loadingMore || currentState.loading || currentState.refreshing) {
            return;
        }

        if (activeTab === "course") return loadCourses("more");
        if (activeTab === "appointment") return loadAppointments("more");
        return loadProducts("more");
    }, [
        activeTab,
        currentState.loading,
        currentState.loadingMore,
        currentState.refreshing,
        hasMore,
        loadAppointments,
        loadCourses,
        loadProducts,
    ]);

    return {
        tabs: TABS,
        activeTab,
        setActiveTab,

        courseState,
        appointmentState,
        productState,
        currentState,
        hasMore,

        refresh,
        loadMore,
    };
}