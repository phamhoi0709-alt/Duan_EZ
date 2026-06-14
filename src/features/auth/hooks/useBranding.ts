import * as React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../../../shared/services/storage/keys";

type AppDomainInfo = {
    domain?: string | null;
};

function safeJsonParse<T>(raw: string | null): T | null {
    if (!raw) return null;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return null;
    }
}

function normalizeDomainText(value?: string | null) {
    if (!value) return "";
    return String(value)
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\/+$/, "");
}

export function useBranding() {
    const [hasCustomDomain, setHasCustomDomain] = React.useState(false);
    const [displayDomain, setDisplayDomain] = React.useState("ezsharing.vn");

    const reloadBranding = React.useCallback(async () => {
        const entries = await AsyncStorage.multiGet([
            STORAGE_KEYS.APP_DOMAIN,
            STORAGE_KEYS.INPUT_DOMAIN,
        ]);

        const rawAppDomain =
            entries.find(([k]) => k === STORAGE_KEYS.APP_DOMAIN)?.[1] ?? null;
        const rawInputDomain =
            entries.find(([k]) => k === STORAGE_KEYS.INPUT_DOMAIN)?.[1] ?? null;

        const appDomain = safeJsonParse<AppDomainInfo>(rawAppDomain);
        const inputDomain = normalizeDomainText(rawInputDomain);
        const apiDomain = normalizeDomainText(appDomain?.domain);

        setHasCustomDomain(!!inputDomain);
        setDisplayDomain(inputDomain || apiDomain || "ezsharing.vn");
    }, []);

    React.useEffect(() => {
        reloadBranding();
    }, [reloadBranding]);

    return {
        hasCustomDomain,
        displayDomain,
        reloadBranding,
    };
}