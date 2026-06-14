import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

import {
    getMessaging,
    getToken,
    subscribeToTopic as subscribeToTopicMod,
    unsubscribeFromTopic as unsubscribeFromTopicMod,
    registerDeviceForRemoteMessages,
    hasPermission,
    requestPermission,
    AuthorizationStatus,
} from "@react-native-firebase/messaging";

const inflight = new Map<string, Promise<void>>();

// 1 instance cho toàn app
const messaging = getMessaging();

async function ensureMessagingReady() {
    // iOS cần register APNs (Android thường true)
    try {
        await registerDeviceForRemoteMessages(messaging);
    } catch {
        // ignore
    }

    // iOS: xin quyền nếu chưa có
    if (Platform.OS === "ios") {
        try {
            const status = await hasPermission(messaging); // AuthorizationStatus :contentReference[oaicite:1]{index=1}
            const enabled =
                status === AuthorizationStatus.AUTHORIZED ||
                status === AuthorizationStatus.PROVISIONAL;

            if (!enabled) {
                await requestPermission(messaging); // :contentReference[oaicite:2]{index=2}
            }
        } catch {
            // ignore
        }
    }
}

export async function subscribeTopic(topic: string) {
    await ensureMessagingReady();
    return subscribeToTopicMod(messaging, topic); // :contentReference[oaicite:3]{index=3}
}

export async function unsubscribeTopic(topic: string) {
    await ensureMessagingReady();
    return unsubscribeFromTopicMod(messaging, topic); // :contentReference[oaicite:4]{index=4}
}

export async function subscribeTopicOnce(topic: string) {
    const token = await getCurrentDeviceTokenSafely();
    if (!token) return;

    const key = `SUB_TOPIC_${topic}_${token}`;

    const existing = inflight.get(key);
    if (existing) return existing;

    const task = (async () => {
        const done = await AsyncStorage.getItem(key);
        if (done === "1") return;

        try {
            await subscribeTopic(topic);
            await AsyncStorage.setItem(key, "1");
        } catch (e) {
            console.warn("[subscribeTopicOnce] failed:", e);
        }
    })().finally(() => inflight.delete(key));

    inflight.set(key, task);
    return task;
}

export async function clearTopicOnceFlags(prefix = "SUB_TOPIC_") {
    try {
        const keys = await AsyncStorage.getAllKeys();
        const topicKeys = keys.filter((k) => k.startsWith(prefix));
        if (topicKeys.length) await AsyncStorage.multiRemove(topicKeys);
    } catch (e) {
        console.warn("[FCM] clearTopicOnceFlags failed:", e);
    }
}

async function getCurrentDeviceTokenSafely(): Promise<string | null> {
    try {
        await ensureMessagingReady();
        const token = await getToken(messaging);
        return token || null;
    } catch (e) {
        console.warn("[FCM] getToken failed:", e);
        return null;
    }
}
