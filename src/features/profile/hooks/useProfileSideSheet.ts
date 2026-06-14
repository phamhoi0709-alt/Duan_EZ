import * as React from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { useAppDispatch } from "../../../store/hooks";
import { resetToLogin } from "../../../app/navigation/navigationRef";
import { getDashboardOverview } from "../api/profileApi";
import type { DashboardOverviewPayload } from "../types/profileOverview.types";
import { clearProfileState } from "../store/profile.slice";
import { clearAuthSession, getAuthSession } from "../../../shared/services/storage/auth.storage";
import { logoutApi } from "../../../shared/services/api/auth.api";
import { deactivateDeviceToken } from "../../notifications/api/userDevices";
import { clearDeviceRegistrationState } from "../../notifications/services/deviceRegister";
// import { clearTopicOnceFlags, unsubscribeTopic } from "../../notifications/topics";
import { chatSocket } from "../../chat/socket/chatSocket";
import { stopNotificationListeners } from "../../../shared/notifications/notification.bootstrap";
import { clearTopicOnceFlags, unsubscribeTopic } from "../../../shared/notifications/topics";

type ShortcutItem = {
    key: string;
    label: string;
    icon: string;
    onPress?: () => void;
};

export function useProfileSideSheet(visible: boolean, onClose: () => void) {
    const navigation = useNavigation<any>();
    const dispatch = useAppDispatch();

    const [overview, setOverview] =
        React.useState<DashboardOverviewPayload | null>(null);
    const [loadingOverview, setLoadingOverview] = React.useState(false);
    const [loggingOut, setLoggingOut] = React.useState(false);

    const loadOverview = React.useCallback(async () => {
        try {
            setLoadingOverview(true);
            const payload = await getDashboardOverview();
            setOverview(payload);
        } catch (error: any) {
            Alert.alert(
                "Không thể tải thông tin",
                error?.message || "Đã xảy ra lỗi."
            );
        } finally {
            setLoadingOverview(false);
        }
    }, []);

    React.useEffect(() => {
        if (!visible) return;
        void loadOverview();
    }, [visible, loadOverview]);

    const navigateAfterClose = React.useCallback(
        (screenName: string, params?: Record<string, any>) => {
            onClose();

            setTimeout(() => {
                navigation.navigate(screenName, params);
            }, 120);
        },
        [navigation, onClose]
    );

    const handleOpenAccountSettings = React.useCallback(() => {
        navigateAfterClose("ProfileStack", {
            screen: "AccountSettings",
        });
    }, [navigateAfterClose]);

    const handleOpenPersonalAffiliate = React.useCallback(() => {
        navigateAfterClose("ProfileStack", {
            screen: "PersonalAffiliateTransactionLog",
        });
    }, [navigateAfterClose]);

    const handleOpenPartnerAffiliate = React.useCallback(() => {
        navigateAfterClose("ProfileStack", {
            screen: "PartnerAffiliate",
        });
    }, [navigateAfterClose]);

    const handleOpenMyOrders = React.useCallback(() => {
        navigateAfterClose("ProfileStack", {
            screen: "MyOrders",
        });
    }, [navigateAfterClose]);

    const shortcutItems = React.useMemo<ShortcutItem[]>(() => {
        return [
            {
                key: "setting",
                label: "Cài đặt tài khoản",
                icon: "settings-outline",
                onPress: handleOpenAccountSettings,
            },
            {
                key: "personal",
                label: "Affiliate cá nhân",
                icon: "person-outline",
                onPress: handleOpenPersonalAffiliate,
            },
            // {
            //     key: "partner",
            //     label: "Affiliate đối tác",
            //     icon: "people-outline",
            //     onPress: handleOpenPartnerAffiliate,
            // },
            {
                key: "orders",
                label: "Đơn hàng của tôi",
                icon: "bag-outline",
                onPress: handleOpenMyOrders,
            },
        ];
    }, [
        handleOpenAccountSettings,
        handleOpenMyOrders,
        handleOpenPersonalAffiliate,
    ]);

    const handleLogoutConfirmed = React.useCallback(async () => {
        if (loggingOut) return;

        setLoggingOut(true);
        try {
            // 1. Call logout API to deactivate server-side
            try {
                const session = await getAuthSession();

                // Deactivate push token to stop receiving notifications
                if (session.pushToken) {
                    await deactivateDeviceToken(session.pushToken);
                }

                await logoutApi({
                    refreshToken: session.refreshToken ?? "",
                    deviceId: session.deviceId ?? "",
                    pushToken: session.pushToken ?? "",
                    platform: session.platform ?? "android",
                });
            } catch (apiError) {
                // Continue with local cleanup even if API fails
                console.warn("[logout] API logout failed, continuing with local cleanup:", apiError);
            }

            // 2. Clear device registration state and topic flags
            await clearDeviceRegistrationState();

            await unsubscribeTopic("all");

            await clearTopicOnceFlags();

            // 3. Disconnect WebSocket immediately to stop receiving messages
            chatSocket.disconnect();

            // 4. Stop notification listeners
            stopNotificationListeners();

            // 5. Clear local auth session (tokens, user info, etc.)
            await clearAuthSession();

            // 6. Clear Redux state
            dispatch(clearProfileState());

            // 7. Close sheet and navigate to login
            onClose();

            setTimeout(() => {
                resetToLogin();
            }, 60);
        } catch (error: any) {
            Alert.alert("Không thể đăng xuất", error?.message || "Đã xảy ra lỗi.");
        } finally {
            setLoggingOut(false);
        }
    }, [dispatch, loggingOut, onClose]);

    const handleLogout = React.useCallback(() => {
        if (loggingOut) return;

        Alert.alert("Đăng xuất", "Bạn có chắc muốn đăng xuất không?", [
            { text: "Huỷ", style: "cancel" },
            {
                text: "Đăng xuất",
                style: "destructive",
                onPress: () => {
                    void handleLogoutConfirmed();
                },
            },
        ]);
    }, [handleLogoutConfirmed, loggingOut]);

    return {
        overview,
        loadingOverview,
        loggingOut,
        reloadOverview: loadOverview,
        handleLogout,

        shortcutItems,
        handleOpenAccountSettings,
        handleOpenPersonalAffiliate,
        handleOpenPartnerAffiliate,
        handleOpenMyOrders,

        onPressAccountDetail: handleOpenAccountSettings,
    };
}
