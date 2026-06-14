import { useEffect } from 'react';
import { Alert } from 'react-native';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { Platform } from 'react-native';

/**
 * Hook to request notification permission on app startup.
 * Uses react-native-permissions for consistent cross-platform behavior.
 */
export function useNotificationPermission() {
  useEffect(() => {
    console.log('[NotificationPermission] Hook mounted, requesting permission...');

    const checkPermission = async () => {
      const permission = Platform.OS === 'ios'
        ? ('ios.permission.NOTIFICATION' as any)
        : ('android.permission.POST_NOTIFICATIONS' as any);

      console.log('[NotificationPermission] Requesting:', permission);

      try {
        const result = await request(permission);
        console.log('[NotificationPermission] Result:', result);
        if (result === RESULTS.GRANTED) {
          console.log('[NotificationPermission] Đã cấp quyền thông báo');
        } else if (result === RESULTS.DENIED) {
          console.log('[NotificationPermission] Đã từ chối quyền thông báo');
        } else if (result === RESULTS.BLOCKED) {
          console.log('[NotificationPermission] Quyền bị chặn - cần vào cài đặt');
          Alert.alert(
            'Cần cấp quyền thông báo',
            'Vui lòng vào Cài đặt > Thông báo để bật thông báo cho ứng dụng'
          );
        } else {
          console.log('[NotificationPermission] Kết quả:', result);
        }
      } catch (error) {
        console.warn('[NotificationPermission] Lỗi khi request quyền:', error);
      }
    };

    checkPermission();
  }, []);
}
