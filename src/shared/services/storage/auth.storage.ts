import AsyncStorage from "@react-native-async-storage/async-storage";
import type { GetEntityByDomainRes } from "../../../features/auth/api/type";
import { STORAGE_KEYS } from "./keys";
import type { AccountInfo } from "./types";

export async function saveAuthSession(params: {
    accessToken: string;
    refreshToken?: string | null;
    accountInfo?: AccountInfo | null;
    appDomain?: GetEntityByDomainRes;
    inputDomain?: string | null;
    deviceId?: string | null;
    platform?: "web" | "android" | "ios" | string | null;
    pushProvider?: "fcm" | "apns" | "webpush" | string | null;
    pushToken?: string | null;
}) {
    const pairs: [string, string][] = [
        [STORAGE_KEYS.ACCESS_TOKEN, params.accessToken],
    ];

    const removeKeys: string[] = [];

    if (params.refreshToken) {
        pairs.push([STORAGE_KEYS.REFRESH_TOKEN, params.refreshToken]);
    }

    if (params.accountInfo) {
        pairs.push([STORAGE_KEYS.USER_INFO, JSON.stringify(params.accountInfo)]);
        pairs.push([
            STORAGE_KEYS.ACCOUNT_ID,
            String(params.accountInfo.accountId),
        ]);
    }

    if (params.appDomain?.payload != null) {
        pairs.push([
            STORAGE_KEYS.APP_DOMAIN,
            JSON.stringify(params.appDomain.payload),
        ]);
    }

    if (params.inputDomain && params.inputDomain.trim()) {
        pairs.push([STORAGE_KEYS.INPUT_DOMAIN, params.inputDomain.trim()]);
    } else if (params.inputDomain === null) {
        removeKeys.push(STORAGE_KEYS.INPUT_DOMAIN);
    }

    if (params.deviceId) {
        pairs.push([STORAGE_KEYS.DEVICE_ID, params.deviceId]);
    }

    if (params.platform) {
        pairs.push([STORAGE_KEYS.PLATFORM, params.platform]);
    }

    if (params.pushProvider) {
        pairs.push([STORAGE_KEYS.PUSH_PROVIDER, params.pushProvider]);
    }

    if (params.pushToken) {
        pairs.push([STORAGE_KEYS.PUSH_TOKEN, params.pushToken]);
    }

    await AsyncStorage.multiSet(pairs);

    if (removeKeys.length > 0) {
        await AsyncStorage.multiRemove(removeKeys);
    }
}

export async function getAuthSession() {
    const entries = await AsyncStorage.multiGet([
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.ACCOUNT_ID,
        STORAGE_KEYS.USER_INFO,
        STORAGE_KEYS.APP_DOMAIN,
        STORAGE_KEYS.INPUT_DOMAIN,
        STORAGE_KEYS.DEVICE_ID,
        STORAGE_KEYS.PLATFORM,
        STORAGE_KEYS.PUSH_PROVIDER,
        STORAGE_KEYS.PUSH_TOKEN,
    ]);

    const get = (k: string) => entries.find(([key]) => key === k)?.[1] ?? null;

    const accessToken = get(STORAGE_KEYS.ACCESS_TOKEN);
    const refreshToken = get(STORAGE_KEYS.REFRESH_TOKEN);
    const accountIdStr = get(STORAGE_KEYS.ACCOUNT_ID);
    const userInfoStr = get(STORAGE_KEYS.USER_INFO);
    const appDomainStr = get(STORAGE_KEYS.APP_DOMAIN);
    const inputDomain = get(STORAGE_KEYS.INPUT_DOMAIN);
    const deviceId = get(STORAGE_KEYS.DEVICE_ID);
    const platform = get(STORAGE_KEYS.PLATFORM);
    const pushProvider = get(STORAGE_KEYS.PUSH_PROVIDER);
    const pushToken = get(STORAGE_KEYS.PUSH_TOKEN);

    return {
        accessToken,
        refreshToken,
        accountId: accountIdStr ? Number(accountIdStr) : null,
        accountInfo: userInfoStr ? (JSON.parse(userInfoStr) as AccountInfo) : null,
        appDomain: appDomainStr ? JSON.parse(appDomainStr) : null,
        inputDomain,
        deviceId,
        platform,
        pushProvider,
        pushToken,
    };
}

export async function clearAuthSession() {
    await AsyncStorage.multiRemove([
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.ACCOUNT_ID,
        STORAGE_KEYS.USER_INFO,
        STORAGE_KEYS.APP_DOMAIN,
        STORAGE_KEYS.INPUT_DOMAIN,
        STORAGE_KEYS.DEVICE_ID,
        STORAGE_KEYS.PLATFORM,
        STORAGE_KEYS.PUSH_PROVIDER,
        STORAGE_KEYS.PUSH_TOKEN,
    ]);
}

export async function setAuthTokens(
    accessToken: string,
    refreshToken?: string | null
) {
    const pairs: [string, string][] = [[STORAGE_KEYS.ACCESS_TOKEN, accessToken]];

    if (refreshToken) {
        pairs.push([STORAGE_KEYS.REFRESH_TOKEN, refreshToken]);
    }

    await AsyncStorage.multiSet(pairs);
}

export async function setInputDomain(inputDomain: string | null) {
    if (inputDomain && inputDomain.trim()) {
        await AsyncStorage.setItem(STORAGE_KEYS.INPUT_DOMAIN, inputDomain.trim());
        return;
    }

    await AsyncStorage.removeItem(STORAGE_KEYS.INPUT_DOMAIN);
}

export async function setAccountInfo(accountInfo: AccountInfo | null) {
    if (!accountInfo) {
        await AsyncStorage.multiRemove([
            STORAGE_KEYS.USER_INFO,
            STORAGE_KEYS.ACCOUNT_ID,
        ]);
        return;
    }

    await AsyncStorage.multiSet([
        [STORAGE_KEYS.USER_INFO, JSON.stringify(accountInfo)],
        [STORAGE_KEYS.ACCOUNT_ID, String(accountInfo.accountId)],
    ]);
}