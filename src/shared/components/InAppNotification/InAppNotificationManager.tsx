import * as React from "react";
import { InAppNotificationContainer, InAppNotificationData } from "./InAppNotificationContainer";
import { Linking } from "react-native";
import { navigationRef } from "../../../app/navigation/navigationRef";
import { useAppDispatch } from "../../../store/hooks";
import { addInAppNotification } from "../../notifications/store/inAppNotification.slice";

const MAX_VISIBLE_NOTIFICATIONS = 3;
const DISMISS_TIMEOUT = 5000;

type InAppNotificationManagerType = {
    show: (notification: Omit<InAppNotificationData, "id">) => void;
    showMany: (notifications: Omit<InAppNotificationData, "id">[]) => void;
    dismiss: (id: string) => void;
    dismissAll: () => void;
};

const InAppNotificationManagerContext = React.createContext<InAppNotificationManagerType | null>(null);

let globalShowFn: ((notification: Omit<InAppNotificationData, "id">) => void) | null = null;

export function showInAppNotification(notification: Omit<InAppNotificationData, "id">) {
    globalShowFn?.(notification);
}

interface InAppNotificationProviderProps {
    children: React.ReactNode;
}

export function InAppNotificationProvider({ children }: InAppNotificationProviderProps) {
    const [notifications, setNotifications] = React.useState<InAppNotificationData[]>([]);
    const dispatch = useAppDispatch();
    const dismissTimeoutsRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

    const cleanupTimeout = React.useCallback((id: string) => {
        const timeout = dismissTimeoutsRef.current.get(id);
        if (timeout) {
            clearTimeout(timeout);
            dismissTimeoutsRef.current.delete(id);
        }
    }, []);

    const dismiss = React.useCallback((id: string) => {
        cleanupTimeout(id);
        setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, [cleanupTimeout]);

    const dismissAll = React.useCallback(() => {
        dismissTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout));
        dismissTimeoutsRef.current.clear();
        setNotifications([]);
    }, []);

    const show = React.useCallback(
        (notification: Omit<InAppNotificationData, "id">) => {
            const id = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const newNotification: InAppNotificationData = {
                ...notification,
                id,
            };

            setNotifications((prev) => {
                const updated = [newNotification, ...prev].slice(0, MAX_VISIBLE_NOTIFICATIONS);
                return updated;
            });

            const timeout = setTimeout(() => {
                dismiss(id);
            }, DISMISS_TIMEOUT);
            dismissTimeoutsRef.current.set(id, timeout);
        },
        [dismiss]
    );

    const showMany = React.useCallback(
        (items: Omit<InAppNotificationData, "id">[]) => {
            items.forEach((notification, index) => {
                setTimeout(() => {
                    show(notification);
                }, index * 300);
            });
        },
        [show]
    );

    const handlePress = React.useCallback(
        async (notification: InAppNotificationData) => {
            dispatch(addInAppNotification(notification));

            if (notification.data?.deeplink) {
                try {
                    const supported = await Linking.canOpenURL(notification.data.deeplink);
                    if (supported) {
                        await Linking.openURL(notification.data.deeplink);
                        return;
                    }
                } catch (error) {
                    console.log("[InAppNotification] Failed to open deeplink:", error);
                }
            }

            if (notification.data?.roomId && navigationRef.isReady()) {
                const roomId = notification.data.roomId;
                const mid = notification.data.messageId;

                try {
                    navigationRef.navigate("HomeTabs", {
                        screen: "Chat",
                        params: {
                            screen: "ChatPageScreens",
                            params: {
                                roomId: Number(roomId),
                                ...(mid ? { mid: Number(mid) } : {}),
                            },
                        },
                    });
                    return;
                } catch (error) {
                    console.log("[InAppNotification] Failed to navigate to chat:", error);
                }
            }
        },
        [dispatch]
    );

    React.useEffect(() => {
        globalShowFn = show;
        return () => {
            globalShowFn = null;
        };
    }, [show]);

    return (
        <InAppNotificationManagerContext.Provider
            value={{ show, showMany, dismiss, dismissAll }}
        >
            {children}
            <InAppNotificationContainer
                notifications={notifications}
                onDismiss={dismiss}
                onPress={handlePress}
            />
        </InAppNotificationManagerContext.Provider>
    );
}

export function useInAppNotificationManager(): InAppNotificationManagerType {
    const context = React.useContext(InAppNotificationManagerContext);
    if (!context) {
        return {
            show: showInAppNotification,
            showMany: () => {},
            dismiss: () => {},
            dismissAll: () => {},
        };
    }
    return context;
}
