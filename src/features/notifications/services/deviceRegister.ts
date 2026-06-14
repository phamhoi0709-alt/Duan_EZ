import { Platform } from "react-native";
import { registerUserDevice } from "../api/userDevices";
import { getOrCreateDeviceId } from "../../../shared/device/deviceId";
import {
  requestPushPermissionIfNeeded,
  getFcmToken,
  onFcmTokenRefresh,
} from "../../../shared/notifications/fcm";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import { STORAGE_KEYS } from "../../../shared/services/storage/keys";

const DEVICE_REGISTRY_KEY = "DEVICE_REGISTERED_TIMESTAMP";

let lastRegisterAttempt = 0;
let isRegistering = false;
let cleanupTokenRefresh: (() => void) | null = null;

type DeviceRegistrationSignature = {
  accountId: number | null;
  userId: number | null;
  pushToken: string;
};

function getUserIdFromSession(session: Awaited<ReturnType<typeof getAuthSession>>) {
  return Number(
    session.accountInfo?.id ??
    (session.accountInfo as any)?.userId ??
    session.appDomain?.userId ??
    0
  ) || null;
}

function sameRegistrationSignature(stored: any, current: DeviceRegistrationSignature) {
  return (
    Number(stored?.accountId ?? 0) === Number(current.accountId ?? 0) &&
    Number(stored?.userId ?? 0) === Number(current.userId ?? 0) &&
    String(stored?.pushToken ?? "") === current.pushToken
  );
}

/**
 * Check if device was recently registered (debounce)
 */
async function wasRecentlyRegistered(signature: DeviceRegistrationSignature): Promise<boolean> {
  try {
    const AsyncStorage = await import("@react-native-async-storage/async-storage").then(m => m.default);
    const raw = await AsyncStorage.getItem(DEVICE_REGISTRY_KEY);
    if (!raw) return false;

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { registeredAt: Number(raw) };
    }

    if (!sameRegistrationSignature(parsed, signature)) return false;

    const elapsed = Date.now() - Number(parsed.registeredAt ?? 0);
    return elapsed < 5 * 60 * 1000; // 5 minutes
  } catch {
    return false;
  }
}

/**
 * Mark device as registered
 */
async function markDeviceRegistered(signature: DeviceRegistrationSignature): Promise<void> {
  try {
    const AsyncStorage = await import("@react-native-async-storage/async-storage").then(m => m.default);
    await AsyncStorage.multiSet([
      [DEVICE_REGISTRY_KEY, JSON.stringify({
        ...signature,
        registeredAt: Date.now(),
      })],
      [STORAGE_KEYS.PUSH_TOKEN, signature.pushToken],
    ]);
  } catch {}
}

/**
 * Đăng ký thiết bị với backend để nhận push notification
 * Luôn đăng ký khi được gọi (không debounce trong login flow)
 * @returns {Promise<void>}
 */
export async function registerDeviceToBackend(force = false) {
  // Debounce: skip if registered recently (chỉ khi không force)
  if (false && !force && await wasRecentlyRegistered({ accountId: null, userId: null, pushToken: "" })) {
    console.log("[deviceRegister] Device was recently registered, skipping...");
    return;
  }

  // Debounce: skip if currently registering
  if (isRegistering) {
    console.log("[deviceRegister] Registration in progress, skipping...");
    return;
  }

  try {
    isRegistering = true;

    // 1. Yêu cầu quyền thông báo
    const enabled = await requestPushPermissionIfNeeded();
    if (!enabled) {
      console.log("[deviceRegister] Push notification permission denied");
      return;
    }

    // 2. Lấy device ID (đã lưu trong AsyncStorage)
    const deviceId = await getOrCreateDeviceId();

    // 3. Lấy FCM token
    const pushToken = await getFcmToken();
    if (!pushToken) {
      console.warn("[deviceRegister] No FCM token available");
      return;
    }

    const session = await getAuthSession();
    const signature: DeviceRegistrationSignature = {
      accountId: session.accountId ?? null,
      userId: getUserIdFromSession(session),
      pushToken,
    };

    if (!force && await wasRecentlyRegistered(signature)) {
      console.log("[deviceRegister] Device already registered for current account, skipping...");
      return;
    }

    // 4. Gửi lên backend
    const platform = Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "web";
    const pushProvider = platform === "ios" ? "apns" : "fcm";

    await registerUserDevice({
      deviceId,
      platform: platform as "android" | "ios" | "web",
      pushProvider,
      pushToken,
    });

    // Mark as registered after successful registration
    await markDeviceRegistered(signature);

    console.log("[deviceRegister] Device registered successfully", {
      accountId: signature.accountId,
      userId: signature.userId,
    });
  } catch (error: any) {
    console.error("[deviceRegister] Registration failed:", error?.response?.data?.message || error?.message || error);
  } finally {
    isRegistering = false;
  }
}

/**
 * Lắng nghe thay đổi FCM token và đăng ký lại với backend
 * @returns {() => void} Hàm cleanup để hủy listener
 */
export function attachDeviceTokenRefreshListener() {
  // Remove existing listener if any
  if (cleanupTokenRefresh) {
    cleanupTokenRefresh();
    cleanupTokenRefresh = null;
  }

  cleanupTokenRefresh = onFcmTokenRefresh(async (newToken: string) => {
    if (!newToken) return;

    try {
      const deviceId = await getOrCreateDeviceId();
      const platform = Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "web";
      const pushProvider = platform === "ios" ? "apns" : "fcm";

      await registerUserDevice({
        deviceId,
        platform: platform as "android" | "ios" | "web",
        pushProvider,
        pushToken: newToken,
      });

      const session = await getAuthSession();
      await markDeviceRegistered({
        accountId: session.accountId ?? null,
        userId: getUserIdFromSession(session),
        pushToken: newToken,
      });

      console.log("[deviceRegister] Token refreshed and re-registered");
    } catch (error: any) {
      console.error("[deviceRegister] Token refresh registration failed:", error?.message || error);
    }
  });

  return () => {
    if (cleanupTokenRefresh) {
      cleanupTokenRefresh();
      cleanupTokenRefresh = null;
    }
  };
}

/**
 * Clear the device registration state (call on logout)
 */
export async function clearDeviceRegistrationState() {
  try {
    const AsyncStorage = await import("@react-native-async-storage/async-storage").then(m => m.default);
    await AsyncStorage.removeItem(DEVICE_REGISTRY_KEY);
  } catch {}
}
