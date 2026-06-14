import * as React from "react";
import { Alert } from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";

import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import {
    getReferralMembersPaginated,
    getReferralSalesTotal,
} from "../api/referralApi";
import { ReferralMember } from "../types/referralPaginated.types";

type ReferralState = {
    referralCode: string;
    appDomain: string;
    referralLink: string;

    page: number;
    pageSize: number;
    totalCount: number;

    totalRevenue: number;
    members: ReferralMember[];

    loading: boolean;
    loadingMore: boolean;
    refreshing: boolean;
};

function buildReferralLink(
    appDomain?: string | null,
    referralCode?: string | null
) {
    const domain = String(appDomain || "").trim();
    const code = String(referralCode || "").trim();

    if (!domain || !code) return "";
    return `https://account.${domain}/registry?ref=${code}`;
}

export function formatMoney(value: number) {
    try {
        return new Intl.NumberFormat("vi-VN").format(value) + "đ";
    } catch {
        return `${value}đ`;
    }
}

export function formatDateTime(value?: string | null) {
    if (!value) return "-";

    const date = new Date(value.replace(" ", "T"));
    if (Number.isNaN(date.getTime())) return value;

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();

    const hh = String(date.getHours()).padStart(2, "0");
    const mi = String(date.getMinutes()).padStart(2, "0");

    return `${hh}:${mi} ${dd}/${mm}/${yyyy}`;
}

export function useReferralListScreen() {
    const [state, setState] = React.useState<ReferralState>({
        referralCode: "",
        appDomain: "",
        referralLink: "",
        page: 1,
        pageSize: 5,
        totalCount: 0,
        totalRevenue: 0,
        members: [],
        loading: true,
        loadingMore: false,
        refreshing: false,
    });

    const loadBaseInfo = React.useCallback(async () => {
        const session = await getAuthSession();

        const appDomain =
            session?.appDomain?.domain ||
            session?.appDomain?.registerDomain ||
            session?.accountInfo?.accountDomain ||
            session?.accountInfo?.domain ||
            "";

        const referralCode = session?.accountInfo?.referralCode || "";
        const referralLink = buildReferralLink(appDomain, referralCode);

        setState((prev) => ({
            ...prev,
            appDomain,
            referralCode,
            referralLink,
        }));
    }, []);

    const loadFirstPage = React.useCallback(async () => {
        try {
            setState((prev) => ({
                ...prev,
                loading: true,
            }));

            await loadBaseInfo();

            const [salesTotal, pageData] = await Promise.all([
                getReferralSalesTotal(),
                getReferralMembersPaginated({
                    page: 1,
                    pageSize: 5,
                    orderBy: "urc.created_time",
                    orderDir: "DESC",
                    filterCriterias: [],
                }),
            ]);

            setState((prev) => ({
                ...prev,
                loading: false,
                refreshing: false,
                page: pageData.page,
                pageSize: pageData.pageSize,
                totalCount: pageData.totalCount,
                totalRevenue: salesTotal,
                members: pageData.list ?? [],
            }));
        } catch (error: any) {
            setState((prev) => ({
                ...prev,
                loading: false,
                refreshing: false,
            }));

            Alert.alert(
                "Không thể tải dữ liệu",
                error?.message || "Đã xảy ra lỗi khi tải danh sách giới thiệu."
            );
        }
    }, [loadBaseInfo]);

    React.useEffect(() => {
        void loadFirstPage();
    }, [loadFirstPage]);

    const handleRefresh = React.useCallback(async () => {
        setState((prev) => ({ ...prev, refreshing: true }));
        await loadFirstPage();
    }, [loadFirstPage]);

    const handleLoadMore = React.useCallback(async () => {
        if (state.loadingMore) return;
        if (state.members.length >= state.totalCount) return;

        try {
            setState((prev) => ({
                ...prev,
                loadingMore: true,
            }));

            const nextPage = state.page + 1;

            const pageData = await getReferralMembersPaginated({
                page: nextPage,
                pageSize: state.pageSize,
                orderBy: "urc.created_time",
                orderDir: "DESC",
                filterCriterias: [],
            });

            setState((prev) => ({
                ...prev,
                loadingMore: false,
                page: pageData.page,
                pageSize: pageData.pageSize,
                totalCount: pageData.totalCount,
                members: [...prev.members, ...(pageData.list ?? [])],
            }));
        } catch (error: any) {
            setState((prev) => ({
                ...prev,
                loadingMore: false,
            }));

            Alert.alert(
                "Không thể tải thêm",
                error?.message || "Đã xảy ra lỗi khi tải thêm dữ liệu."
            );
        }
    }, [
        state.loadingMore,
        state.members.length,
        state.page,
        state.pageSize,
        state.totalCount,
    ]);

    const handleCopyLink = React.useCallback(() => {
        if (!state.referralLink) {
            Alert.alert("Thiếu dữ liệu", "Chưa có link giới thiệu để sao chép.");
            return;
        }

        Clipboard.setString(state.referralLink);
        Alert.alert("Đã sao chép", "Link giới thiệu đã được sao chép.");
    }, [state.referralLink]);

    const handleCopyCode = React.useCallback(() => {
        if (!state.referralCode) {
            Alert.alert("Thiếu dữ liệu", "Chưa có mã giới thiệu để sao chép.");
            return;
        }

        Clipboard.setString(state.referralCode);
        Alert.alert("Đã sao chép", "Mã giới thiệu đã được sao chép.");
    }, [state.referralCode]);

    const handleShareFacebook = React.useCallback(() => {
        Alert.alert("Facebook", "Nối logic share Facebook ở đây.");
    }, []);

    const handleShareTwitter = React.useCallback(() => {
        Alert.alert("Twitter", "Nối logic share Twitter ở đây.");
    }, []);

    const handleShareWhatsapp = React.useCallback(() => {
        Alert.alert("WhatsApp", "Nối logic share WhatsApp ở đây.");
    }, []);

    return {
        ...state,
        handleRefresh,
        handleLoadMore,
        handleCopyLink,
        handleCopyCode,
        handleShareFacebook,
        handleShareTwitter,
        handleShareWhatsapp,
    };
}