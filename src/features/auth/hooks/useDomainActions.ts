import * as React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../../../shared/services/storage/keys";
import { getEntityByDomain } from "../api/domain.api";

function normalizeDomain(input: string) {
    let s = (input || "").trim();
    s = s.replace(/^https?:\/\//i, "");
    s = s.split("/")[0].split("?")[0].split("#")[0];
    s = s.replace(/\s+/g, "");
    return s;
}

export function useDomainActions(onSuccess?: () => void) {
    const [domain, setDomain] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const handleSave = React.useCallback(async () => {
        const d = normalizeDomain(domain);

        if (!d) {
            setError("Vui lòng nhập domain (vd: ezsharing.vn)");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const res = await getEntityByDomain(d);
            const accountId = res?.payload?.id;

            if (!accountId) {
                throw new Error("Không lấy được account_id từ domain");
            }

            await AsyncStorage.multiSet([
                [STORAGE_KEYS.ACCOUNT_ID, String(accountId)],
                [STORAGE_KEYS.APP_DOMAIN, JSON.stringify(res.payload)],
                [STORAGE_KEYS.INPUT_DOMAIN, d],
            ]);

            onSuccess?.();
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Lỗi lấy thông tin hệ thống theo domain";
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, [domain, onSuccess]);

    return {
        domain,
        setDomain,
        loading,
        error,
        handleSave,
    };
}