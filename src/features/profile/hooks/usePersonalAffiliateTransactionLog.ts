import * as React from "react";
import { Alert } from "react-native";

import { getPersonalAffiliateTransactionLogs } from "../api/personalAffiliateApi";
import type {
    PersonalAffiliateTransactionLogItem,
    PersonalAffiliateTransactionLogPaginatedPayload,
} from "../types/personalAffiliate.types";

const PAGE_SIZE = 5;

function sortAndNormalize(
    payload: PersonalAffiliateTransactionLogPaginatedPayload
): PersonalAffiliateTransactionLogPaginatedPayload {
    return {
        page: payload.page ?? 1,
        pageSize: payload.pageSize ?? PAGE_SIZE,
        totalCount: payload.totalCount ?? 0,
        list: payload.list ?? [],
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

export function getPaymentStatusText(value?: number | null) {
    if (value === null || value === undefined) return "-";

    switch (value) {
        case 0:
            return "Chờ xử lý";
        case 1:
            return "Đã thanh toán";
        case 2:
            return "Đang đối soát";
        case 3:
            return "Từ chối";
        default:
            return `Trạng thái ${value}`;
    }
}

export function usePersonalAffiliateTransactionLog() {
    const [page, setPage] = React.useState(1);
    const [pageSize] = React.useState(PAGE_SIZE);
    const [totalCount, setTotalCount] = React.useState(0);
    const [items, setItems] = React.useState<PersonalAffiliateTransactionLogItem[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [refreshing, setRefreshing] = React.useState(false);
    const [loadingMore, setLoadingMore] = React.useState(false);

    const fetchPage = React.useCallback(
        async (nextPage: number, mode: "replace" | "append") => {
            const payload = await getPersonalAffiliateTransactionLogs({
                page: nextPage,
                pageSize,
                orderBy: "commission_record.payment_time",
                orderDir: "DESC",
                filterCriterias: [],
            });

            const data = sortAndNormalize(payload);

            setPage(data.page);
            setTotalCount(data.totalCount);

            setItems((prev) =>
                mode === "append" ? [...prev, ...data.list] : data.list
            );
        },
        [pageSize]
    );

    const loadInitial = React.useCallback(async () => {
        try {
            setLoading(true);
            await fetchPage(1, "replace");
        } catch (error: any) {
            Alert.alert(
                "Không thể tải dữ liệu",
                error?.message || "Đã xảy ra lỗi khi tải lịch sử giao dịch."
            );
        } finally {
            setLoading(false);
        }
    }, [fetchPage]);

    React.useEffect(() => {
        void loadInitial();
    }, [loadInitial]);

    const handleRefresh = React.useCallback(async () => {
        try {
            setRefreshing(true);
            await fetchPage(1, "replace");
        } catch (error: any) {
            Alert.alert(
                "Không thể làm mới",
                error?.message || "Đã xảy ra lỗi khi làm mới dữ liệu."
            );
        } finally {
            setRefreshing(false);
        }
    }, [fetchPage]);

    const handleLoadMore = React.useCallback(async () => {
        if (loadingMore) return;
        if (items.length >= totalCount) return;

        try {
            setLoadingMore(true);
            await fetchPage(page + 1, "append");
        } catch (error: any) {
            Alert.alert(
                "Không thể tải thêm",
                error?.message || "Đã xảy ra lỗi khi tải thêm dữ liệu."
            );
        } finally {
            setLoadingMore(false);
        }
    }, [fetchPage, items.length, loadingMore, page, totalCount]);

    return {
        items,
        page,
        pageSize,
        totalCount,
        loading,
        refreshing,
        loadingMore,
        handleRefresh,
        handleLoadMore,
    };
}