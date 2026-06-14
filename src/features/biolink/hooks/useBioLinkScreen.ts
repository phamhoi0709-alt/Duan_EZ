import * as React from "react";
import { Linking, Alert } from "react-native";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import type { BioLink } from "../types/biolink.types";
import { getBioLinksPaginated } from "../store/biolinkSlice";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import {
    normalizeBaseDomain,
    resolveStoredAppDomain,
} from "../utils/biolinkUrl";

const EZLINK_URL = "https://account.ezsharing.vn/ezlink";

export function useBioLinkScreen() {
    const dispatch = useAppDispatch();
    const loading = useAppSelector((s) => (s as any).bioLink?.loading);
    const data = useAppSelector((s) => (s as any).bioLink?.data);

    const [baseDomain, setBaseDomain] = React.useState<string>("https://ezsharing.vn");

    const list: BioLink[] = data?.list ?? [];

    const loadBaseDomain = React.useCallback(async () => {
        try {
            const session = await getAuthSession();
            const stored = resolveStoredAppDomain(session?.inputDomain);

            setBaseDomain(normalizeBaseDomain(stored ?? "ezsharing.vn"));
        } catch {
            setBaseDomain("https://ezsharing.vn");
        }
    }, []);

    const refresh = React.useCallback(async () => {
        await dispatch(
            getBioLinksPaginated({
                page: "1",
                pageSize: "10",
                orderBy: "created_time",
                orderDir: "DESC",
                filterCriterias: [],
            }) as any
        );
    }, [dispatch]);

    React.useEffect(() => {
        refresh();
        void loadBaseDomain();
    }, [refresh, loadBaseDomain]);

    const openBioLinkWeb = React.useCallback(async () => {
        try {
            await Linking.openURL(EZLINK_URL);
        } catch (error: any) {
            Alert.alert("Không thể mở", error?.message || "Đã xảy ra lỗi.");
        }
    }, []);

    const onPressItem = React.useCallback((item: BioLink) => {
        void item;
    }, []);

    const onLongPressItem = React.useCallback((item: BioLink) => {
        void item;
    }, []);

    const onPressMore = React.useCallback(() => { }, []);

    return {
        loading: !!loading,
        list,
        totalCount: data?.totalCount ?? 0,
        refresh,
        onPressItem,
        onLongPressItem,
        onPressMore,
        openBioLinkWeb,
        baseDomain,
    };
}