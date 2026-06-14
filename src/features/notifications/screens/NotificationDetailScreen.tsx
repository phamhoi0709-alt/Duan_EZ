import * as React from "react";
import {
    Image,
    Linking,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import AppButton from "../../../shared/components/ui/Button/AppButton";
import { gradients } from "../../../shared/theme/gradients";
import type { RootStackParamList } from "../../../app/navigation/types/RootStackParamList";
import type { NotificationItemModel } from "../types/notification.types";
import {
    buildNotificationImageUrl,
    formatNotificationTime,
    getNotificationMeta,
} from "../utils/notification.utils";
import { useAppSelector } from "../../../store/hooks";

type Props = NativeStackScreenProps<RootStackParamList, "NotificationDetail">;

function stripHtml(value?: string | null) {
    return String(value ?? "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>/gi, "\n")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\n{3,}/g, "\n\n")
        .replace(/[ \t]{2,}/g, " ")
        .trim();
}

function parseData(value: Props["route"]["params"]["data"]) {
    if (!value) return null;
    if (typeof value === "object") return value;

    try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
        return null;
    }
}

function pickCourseId(item: Partial<NotificationItemModel>, data?: Record<string, any> | null) {
    const raw =
        data?.courseId ??
        data?.course_id ??
        data?.productId ??
        data?.entityId ??
        item.entityId;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
}

function pickNotificationImage(
    item: Partial<NotificationItemModel>,
    params: Props["route"]["params"],
    data?: Record<string, any> | null
) {
    return (
        item.imageUrl ??
        params.imageUrl ??
        data?.senderAvatarUrl ??
        data?.senderAvatarSlug ??
        data?.senderSlug ??
        data?.avatarUrl ??
        data?.avatarSlug ??
        data?.userAvatarSlug ??
        data?.imageUrl ??
        data?.imageSlug ??
        data?.slug ??
        null
    );
}

export default function NotificationDetailScreen() {
    const navigation = useNavigation<Props["navigation"]>();
    const route = useRoute<Props["route"]>();
    const params = route.params ?? {};

    const notifications = useAppSelector((s) => s.notification.data?.list ?? []);
    const storedItem = React.useMemo(() => {
        const id = Number(params.notificationId ?? params.item?.notificationId);
        if (!id) return null;
        return notifications.find((item) => Number(item.notificationId) === id) ?? null;
    }, [notifications, params.item?.notificationId, params.notificationId]);

    const item = (params.item ?? storedItem ?? {}) as Partial<NotificationItemModel>;
    const data = parseData(params.data) ?? item.data ?? null;
    const type = String(item.type ?? params.type ?? data?.type ?? "SYSTEM");
    const meta = getNotificationMeta(type);

    const title = stripHtml(
        item.title ??
        params.title ??
        data?.title ??
        data?.notificationTitle ??
        "Thông báo"
    );
    const content = stripHtml(
        item.content ??
        params.content ??
        data?.content ??
        data?.body ??
        data?.messageContent ??
        data?.notificationBody ??
        "Bạn có thông báo mới."
    );
    const imageUri = buildNotificationImageUrl(pickNotificationImage(item, params, data));
    const createdAt = item.createdAt ?? params.createdAt ?? data?.createdAt ?? null;
    const deeplink = item.deeplink ?? params.deeplink ?? data?.deeplink ?? null;
    const url = item.url ?? params.url ?? data?.url ?? null;

    const relatedUrl = React.useMemo(() => {
        if (deeplink || url) return deeplink || url;

        const courseId = pickCourseId(item, data);
        if (
            courseId &&
            ["COURSE_ORDER_CREATED", "COURSE_PURCHASE_REQUEST", "COURSE_ORDER_REQUESTED"].includes(type)
        ) {
            return `https://account.ezsharing.vn/academy/course?courseId=${courseId}`;
        }

        return null;
    }, [data, deeplink, item, type, url]);

    const handleOpenRelated = React.useCallback(() => {
        if (relatedUrl) {
            void Linking.openURL(relatedUrl);
        }
    }, [relatedUrl]);

    return (
        <View style={styles.container}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.gradientWrap}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        title="Chi tiết thông báo"
                        subtitle={meta.label}
                        leftMode="back"
                        onPressLeft={() => navigation.goBack()}
                        useGradient={false}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                        }}
                    />
                </SafeAreaView>
            </LinearGradient>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
                ) : null}

                <View style={styles.metaRow}>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{meta.label}</Text>
                    </View>
                    <Text style={styles.timeText}>{formatNotificationTime(createdAt)}</Text>
                </View>

                <Text style={styles.title}>{title}</Text>
                <Text style={styles.body}>{content}</Text>

                {relatedUrl ? (
                    <View style={styles.actionWrap}>
                        <AppButton
                            title="Mở trang liên quan"
                            onPress={handleOpenRelated}
                        />
                    </View>
                ) : null}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
    },
    gradientWrap: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },
    content: {
        padding: 16,
        paddingBottom: 32,
    },
    image: {
        width: "100%",
        aspectRatio: 16 / 9,
        borderRadius: 12,
        marginBottom: 16,
        backgroundColor: "#E5E7EB",
    },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
        gap: 12,
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "#EEF2FF",
    },
    badgeText: {
        color: "#4F46E5",
        fontSize: 12,
        fontWeight: "700",
    },
    timeText: {
        flex: 1,
        textAlign: "right",
        color: "#6B7280",
        fontSize: 12,
    },
    title: {
        color: "#111827",
        fontSize: 20,
        lineHeight: 28,
        fontWeight: "800",
    },
    body: {
        marginTop: 12,
        color: "#374151",
        fontSize: 15,
        lineHeight: 24,
    },
    actionWrap: {
        marginTop: 24,
    },
});
