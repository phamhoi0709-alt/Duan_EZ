import * as React from "react";
import { Alert, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { STORAGE_KEYS } from "../../../shared/services/storage/keys";
import { getFcmToken } from "../../../shared/notifications/notification.core";
import { requestPushPermissionIfNeeded } from "../../../shared/notifications/fcm";
import { getOrCreateDeviceId } from "../../../shared/device/deviceId";
import { getEntityByDomain } from "../api/domain.api";
import {
    attachDeviceTokenRefreshListener,
    registerDeviceToBackend,
} from "../../notifications/services/deviceRegister";
import { loginApi } from "../api/auth.api";
import { deactivateDeviceToken } from "../../notifications/api/userDevices";

const DEFAULT_DOMAIN = "ezsharing.vn";

function isValidEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function readStoredUserId(value: string | null) {
    if (!value) return 0;
    try {
        const parsed = JSON.parse(value);
        return Number(parsed?.id ?? parsed?.userId ?? 0) || 0;
    } catch {
        return 0;
    }
}

export function useLoginActions() {
    const navigation = useNavigation();

    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [loading, setLoading] = React.useState(false);

    const handleLogin = React.useCallback(async () => {
        const em = email.trim();
        const pw = password;

        if (!em) return Alert.alert("Lỗi", "Vui lòng nhập email");
        if (!isValidEmail(em)) return Alert.alert("Lỗi", "Email không hợp lệ");
        if (!pw) return Alert.alert("Lỗi", "Vui lòng nhập mật khẩu");

        setLoading(true);
        try {
            let appDomainStr = await AsyncStorage.getItem(STORAGE_KEYS.APP_DOMAIN);
            let accountIdStr = await AsyncStorage.getItem(STORAGE_KEYS.ACCOUNT_ID);

            if (!appDomainStr || !accountIdStr) {
                const res = await getEntityByDomain(DEFAULT_DOMAIN);
                const accountId = res?.payload?.id;

                if (!accountId) {
                    throw new Error("Không lấy được cấu hình mặc định từ domain");
                }

                appDomainStr = JSON.stringify(res.payload);
                accountIdStr = String(accountId);

                await AsyncStorage.multiSet([
                    [STORAGE_KEYS.ACCOUNT_ID, accountIdStr],
                    [STORAGE_KEYS.APP_DOMAIN, appDomainStr],
                ]);

                await AsyncStorage.removeItem(STORAGE_KEYS.INPUT_DOMAIN);
            }

            const accountId = Number(accountIdStr);
            const deviceId = await getOrCreateDeviceId();
            await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);

            const platform =
                Platform.OS === "ios"
                    ? "ios"
                    : Platform.OS === "android"
                        ? "android"
                        : "web";

            const pushProvider = platform === "ios" ? "apns" : "fcm";
            const oldPushToken = await AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);
            const oldUserId = readStoredUserId(
                await AsyncStorage.getItem(STORAGE_KEYS.USER_INFO)
            );
            let pushToken = oldPushToken;

            const granted = await requestPushPermissionIfNeeded();
            if (granted) {
                pushToken = await getFcmToken();
            }

            pushToken = pushToken ?? "";

            if (oldPushToken && oldPushToken !== pushToken) {
                try {
                    await deactivateDeviceToken(oldPushToken);
                } catch (e) {
                    console.warn("[login] Failed to deactivate old token:", e);
                }
            }

            if (pushToken) {
                await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, pushToken);
            }

            const res = await loginApi({
                accountId,
                email: em,
                password: pw,
                deviceId,
                platform,
                pushProvider,
                pushToken,
            });

            const accessToken = res?.payload?.accessToken;
            const refreshToken = res?.payload?.refreshToken;
            const userInfo = res?.payload?.user;

            if (!accessToken || !userInfo) {
                throw new Error("Response thiếu accessToken hoặc userInfo");
            }

            const newUserId = Number(userInfo?.id ?? (userInfo as any)?.userId ?? 0) || 0;
            if (
                oldPushToken &&
                oldPushToken === pushToken &&
                oldUserId > 0 &&
                newUserId > 0 &&
                oldUserId !== newUserId
            ) {
                try {
                    await deactivateDeviceToken(oldPushToken);
                } catch (e) {
                    console.warn("[login] Failed to deactivate token for previous user:", e);
                }
            }

            await AsyncStorage.multiSet([
                [STORAGE_KEYS.ACCESS_TOKEN, accessToken],
                [STORAGE_KEYS.USER_INFO, JSON.stringify(userInfo)],
                ...(refreshToken
                    ? [[STORAGE_KEYS.REFRESH_TOKEN, refreshToken] as [string, string]]
                    : []),
                [STORAGE_KEYS.PLATFORM, platform],
                [STORAGE_KEYS.PUSH_PROVIDER, pushProvider],
                [STORAGE_KEYS.PUSH_TOKEN, pushToken],
            ]);

            await registerDeviceToBackend(true);

            attachDeviceTokenRefreshListener();

            navigation.reset({
                index: 0,
                routes: [{ name: "HomeTabs" as never }],
            });
        } catch (e: any) {
            const msg = e?.response?.data?.message || e?.message || "Đăng nhập thất bại";
            Alert.alert("Lỗi", msg);
        } finally {
            setLoading(false);
        }
    }, [email, password, navigation]);

    return {
        email,
        setEmail,
        password,
        setPassword,
        loading,
        handleLogin,
    };
}
