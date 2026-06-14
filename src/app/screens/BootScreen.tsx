import React from "react";
import {
    View,
    StyleSheet,
    Image,
    Animated,
    Easing,
    StatusBar,
    Platform,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";

import { resolveStartRoute } from "../../shared/services/bootstrap/boot";
import { getAuthSession } from "../../shared/services/storage/auth.storage";
import {
    registerDeviceToBackend,
    attachDeviceTokenRefreshListener,
} from "../../features/notifications/services/deviceRegister";
import { subscribeTopicOnce } from "../../shared/notifications/topics";
import { STORAGE_KEYS } from "../../shared/services/storage/keys";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    getInitialNotification,
    getNotifeeInitialNotification,
} from "../../shared/notifications/notification.core";
import { gradients } from "../../shared/theme/gradients";

function toPositiveNumber(value: unknown): number {
    const n = Number(value ?? 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

function toOptionalString(value: unknown): string | undefined {
    const text = String(value ?? "").trim();
    return text.length > 0 ? text : undefined;
}

function buildInitialNotificationDetailParams(
    fcmInitial: any,
    notifeeInitial: any
) {
    const data =
        notifeeInitial?.notification?.data ??
        fcmInitial?.data ??
        null;

    if (!data) return null;
    if (toOptionalString(data.roomId)) return null;

    const notificationId = toPositiveNumber(
        data.notificationId ?? data.id ?? data.entityId
    );
    const title =
        toOptionalString(data.title) ??
        toOptionalString(data.notificationTitle) ??
        toOptionalString(fcmInitial?.notification?.title);
    const content =
        toOptionalString(data.content) ??
        toOptionalString(data.messageContent) ??
        toOptionalString(data.body) ??
        toOptionalString(data.notificationBody) ??
        toOptionalString(data.description) ??
        toOptionalString(fcmInitial?.notification?.body);

    if (!notificationId && !title && !content) return null;

    return {
        ...(notificationId ? { notificationId } : {}),
        type: toOptionalString(data.type),
        title,
        content,
        imageUrl: toOptionalString(data.imageUrl ?? data.imageSlug ?? data.slug),
        createdAt: toOptionalString(data.createdAt),
        deeplink: toOptionalString(data.deeplink),
        url: toOptionalString(data.url),
        data: toOptionalString(data.payload) ?? JSON.stringify(data),
    };
}

// function SplashLogo() {
//     const scale = React.useRef(new Animated.Value(0.88)).current;
//     const opacity = React.useRef(new Animated.Value(0.4)).current;

//     React.useEffect(() => {
//         Animated.parallel([
//             Animated.timing(scale, {
//                 toValue: 1,
//                 duration: 800,
//                 easing: Easing.out(Easing.ease),
//                 useNativeDriver: true,
//             }),
//             Animated.timing(opacity, {
//                 toValue: 1,
//                 duration: 800,
//                 easing: Easing.out(Easing.ease),
//                 useNativeDriver: true,
//             }),
//         ]).start();
//     }, [opacity, scale]);

//     return (
//         <Animated.View
//             style={[
//                 styles.logoWrap,
//                 {
//                     opacity,
//                     transform: [{ scale }],
//                 },
//             ]}
//         >
//             <View style={styles.logoCircle}>
//                 <Image
//                     source={require("../../assets/images/logo_app.png")}
//                     style={styles.logo}
//                     resizeMode="contain"
//                 />
//             </View>
//         </Animated.View>
//     );
// }

export default function BootScreen({ navigation }: any) {
    React.useEffect(() => {
        let cleanupTokenRefresh: null | (() => void) = null;
        let cancelled = false;

        (async () => {
            const [start] = await Promise.all([
                resolveStartRoute(),
            ]);

            if (cancelled) return;

            const [domain, accountIdStr] = await AsyncStorage.multiGet([
                STORAGE_KEYS.APP_DOMAIN,
                STORAGE_KEYS.ACCOUNT_ID,
            ]).then((arr) => [arr[0]?.[1] ?? null, arr[1]?.[1] ?? null]);

            const hasDomain =
                !!domain && domain !== "null" && domain !== "undefined";
            const hasAccountId =
                !!accountIdStr && Number(accountIdStr) > 0;

            const session = await getAuthSession().catch(() => null);
            const isLoggedIn = !!session?.accessToken;

            if (!isLoggedIn) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: "DomainInput" }],
                });
                return;
            }

            if (!hasDomain || !hasAccountId) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: "DomainInput" }],
                });
                return;
            }

            try {
                await subscribeTopicOnce("all");
            } catch (e) {
                console.error("Subscribe topic failed:", e);
            }

            try {
                await registerDeviceToBackend();
            } catch (e) {
                console.error("Đăng ký thiết bị thất bại:", e);
            }

            cleanupTokenRefresh = attachDeviceTokenRefreshListener();

            if (cancelled) return;

            const [fcmInitial, notifeeInitial] = await Promise.all([
                getInitialNotification().catch(() => null),
                getNotifeeInitialNotification().catch(() => null),
            ]);

            const roomId =
                toPositiveNumber(notifeeInitial?.notification?.data?.roomId) ||
                toPositiveNumber(fcmInitial?.data?.roomId);

            const mid =
                toPositiveNumber(notifeeInitial?.notification?.data?.messageId) ||
                toPositiveNumber(fcmInitial?.data?.messageId);

            if (roomId > 0) {
                navigation.reset({
                    index: 0,
                    routes: [
                        {
                            name: "HomeTabs",
                            state: {
                                index: 0,
                                routes: [
                                    {
                                        name: "Chat",
                                        state: {
                                            index: 0,
                                            routes: [
                                                {
                                                    name: "ChatPageScreens",
                                                    params: {
                                                        roomId,
                                                        ...(mid > 0 ? { mid } : {}),
                                                    },
                                                },
                                            ],
                                        },
                                    },
                                ],
                            },
                        },
                    ],
                });
                return;
            }

            const notificationDetailParams = buildInitialNotificationDetailParams(
                fcmInitial,
                notifeeInitial
            );

            if (notificationDetailParams) {
                navigation.reset({
                    index: 1,
                    routes: [
                        { name: start },
                        {
                            name: "NotificationDetail",
                            params: notificationDetailParams,
                        },
                    ],
                });
                return;
            }

            navigation.reset({
                index: 0,
                routes: [{ name: start }],
            });
        })();

        return () => {
            cancelled = true;
            if (cleanupTokenRefresh) cleanupTokenRefresh();
        };
    }, [navigation]);

    return (
        <LinearGradient
            colors={gradients.primaryVertical.colors}
            start={gradients.primaryVertical.start}
            end={gradients.primaryVertical.end}
            style={styles.container}
        >
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />
            {/* <SplashLogo /> */}
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },

    logoWrap: {
        alignItems: "center",
        justifyContent: "center",
    },

    logoCircle: {
        width: 140,
        height: 140,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fff",
    },

    logo: {
        width: 120,
        height: 120,
    },
});
