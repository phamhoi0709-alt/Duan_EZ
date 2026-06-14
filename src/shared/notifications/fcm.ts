import { getApp } from '@react-native-firebase/app';
import {
  getMessaging,
  requestPermission,
  getToken,
  onTokenRefresh,
  AuthorizationStatus,
  registerDeviceForRemoteMessages,
} from '@react-native-firebase/messaging';

const messaging = getMessaging(getApp());

/**
 * Yêu cầu quyền gửi thông báo
 */
export async function requestPushPermissionIfNeeded() {
  try {
    const authStatus = await requestPermission(messaging);
    const enabled =
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL;
    return enabled;
  } catch (error) {
    console.warn("[fcm] requestPermission error:", error);
    return false;
  }
}

/**
 * Lấy FCM token
 */
export async function getFcmToken() {
  try {
    await registerDeviceForRemoteMessages(messaging);
  } catch (error) {
    console.warn("[fcm] registerDeviceForRemoteMessages error:", error);
  }

  try {
    return await getToken(messaging);
  } catch (error) {
    console.warn("[fcm] getToken error:", error);
    return null;
  }
}

/**
 * Lắng nghe thay đổi FCM token
 */
export function onFcmTokenRefresh(cb: (token: string) => void) {
  return onTokenRefresh(messaging, cb);
}
