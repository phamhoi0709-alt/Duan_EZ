import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Image,
    Dimensions,
    Animated,
    PanResponder,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - 32;
const CARD_MARGIN = 16;
const ANIM_DURATION = 300;
const AUTO_DISMISS_DELAY = 4000;
const SWIPE_THRESHOLD = 300;

export interface InAppNotificationData {
    id: string;
    title: string;
    body: string;
    imageUrl?: string | null;
    appIconUrl?: string | null; // App logo from accountLogoSlug (shown as small overlay icon)
    icon?: string;
    iconColor?: string;
    type?: string;
    data?: Record<string, any>;
    onPress?: (data: InAppNotificationData) => void;
    onDismiss?: (id: string) => void;
}

interface InAppNotificationItemProps {
    notification: InAppNotificationData;
    onDismiss: (id: string) => void;
    onPress: (notification: InAppNotificationData) => void;
}

const InAppNotificationItem = React.memo(function InAppNotificationItem({
    notification,
    onDismiss,
    onPress,
}: InAppNotificationItemProps) {
    const translateY = React.useRef(new Animated.Value(-150)).current;
    const opacity = React.useRef(new Animated.Value(0)).current;
    const translateX = React.useRef(new Animated.Value(0)).current;

    const handleDismiss = React.useCallback(() => {
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: -150,
                duration: ANIM_DURATION,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0,
                duration: ANIM_DURATION,
                useNativeDriver: true,
            }),
        ]).start(() => {
            onDismiss(notification.id);
        });
    }, [notification.id, onDismiss, translateY, opacity]);

    React.useEffect(() => {
        Animated.parallel([
            Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver: true,
                tension: 80,
                friction: 12,
            }),
            Animated.timing(opacity, {
                toValue: 1,
                duration: ANIM_DURATION,
                useNativeDriver: true,
            }),
        ]).start();

        const timer = setTimeout(() => {
            handleDismiss();
        }, AUTO_DISMISS_DELAY);

        return () => clearTimeout(timer);
    }, [handleDismiss, opacity, translateY]);

    const panResponder = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
            },
            onPanResponderMove: (_, gestureState) => {
                if (gestureState.dy < 0) {
                    translateY.setValue(gestureState.dy);
                }
                if (Math.abs(gestureState.dx) > Math.abs(gestureState.dy)) {
                    translateX.setValue(gestureState.dx);
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dy < -SWIPE_THRESHOLD || gestureState.dx > SWIPE_THRESHOLD) {
                    handleDismiss();
                } else {
                    Animated.spring(translateY, {
                        toValue: 0,
                        useNativeDriver: true,
                        tension: 80,
                        friction: 12,
                    }).start();
                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                        tension: 80,
                        friction: 12,
                    }).start();
                }
            },
        })
    ).current;

    const handlePress = React.useCallback(() => {
        onPress(notification);
        handleDismiss();
    }, [notification, onPress, handleDismiss]);

    const renderAvatarWithAppIcon = () => (
        <View style={styles.avatarWrapper}>
            {notification.imageUrl ? (
                <Image
                    source={{ uri: notification.imageUrl }}
                    style={styles.avatar}
                    defaultSource={require("../../../assets/images/ic_stat_notify.png")}
                />
            ) : (
                <View style={[styles.iconContainer, notification.iconColor && { backgroundColor: notification.iconColor }]}>
                    {notification.icon ? (
                        <Ionicons
                            name={notification.icon as any}
                            size={24}
                            color="#FFFFFF"
                        />
                    ) : (
                        <Ionicons
                            name="notifications"
                            size={24}
                            color="#FFFFFF"
                        />
                    )}
                </View>
            )}
            <View style={styles.appIconBadge}>
                {notification.appIconUrl ? (
                    <Image
                        source={{ uri: notification.appIconUrl }}
                        style={styles.appIconImage}
                    />
                ) : (
                    <Image
                        source={require("../../../assets/images/logo_app.png")}
                        style={styles.appIconImage}
                        defaultSource={require("../../../assets/images/ic_stat_notify.png")}
                    />
                )}
            </View>
        </View>
    );

    return (
        <Animated.View
            style={[
                styles.card,
                {
                    transform: [{ translateY }, { translateX }],
                    opacity,
                },
            ]}
            {...panResponder.panHandlers}
        >
            <TouchableOpacity
                style={styles.cardContent}
                onPress={handlePress}
                activeOpacity={0.95}
            >
                {renderAvatarWithAppIcon()}

                <View style={styles.textContainer}>
                    <Text style={styles.title} numberOfLines={12}>
                        {notification.title}
                    </Text>
                    <Text style={styles.body} numberOfLines={50}>
                        {notification.body}
                    </Text>

                </View>

                <TouchableOpacity
                    style={styles.closeButton}
                    onPress={handleDismiss}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="close" size={18} color="rgba(255,255,255,0.7)" />
                </TouchableOpacity>
            </TouchableOpacity>
        </Animated.View>
    );
});

interface InAppNotificationContainerProps {
    notifications: InAppNotificationData[];
    onDismiss: (id: string) => void;
    onPress: (notification: InAppNotificationData) => void;
}

const InAppNotificationContainer = React.memo(function InAppNotificationContainer({
    notifications,
    onDismiss,
    onPress,
}: InAppNotificationContainerProps) {
    if (notifications.length === 0) return null;

    return (
        <View style={styles.container} pointerEvents="box-none">
            {notifications.map((notification) => (
                <InAppNotificationItem
                    key={notification.id}
                    notification={notification}
                    onDismiss={onDismiss}
                    onPress={onPress}
                />
            ))}
        </View>
    );
});

export { InAppNotificationContainer };

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        top: 50,
        left: 0,
        right: 0,
        zIndex: 9999,
        paddingHorizontal: CARD_MARGIN,
    },
    card: {
        width: CARD_WIDTH,
        backgroundColor: "#1E293B",
        borderRadius: 16,
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        overflow: "hidden",
    },
    cardContent: {
        flexDirection: "row",
        alignItems: "center",
        padding: 14,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: "rgba(255,255,255,0.1)",
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#3B82F6",
        alignItems: "center",
        justifyContent: "center",
    },
    textContainer: {
        flex: 1,
        marginLeft: 12,
        marginRight: 8,
    },
    title: {
        fontSize: 15,
        fontWeight: "600",
        color: "#FFFFFF",
        marginBottom: 2,
    },
    body: {
        fontSize: 13,
        color: "rgba(255,255,255,0.7)",
        lineHeight: 18,
    },
    closeButton: {
        padding: 4,
    },
    avatarWrapper: {
        position: "relative",
        width: 52,
        height: 52,
    },
    appIconBadge: {
        position: "absolute",
        right: -4,
        bottom: -4,
        width: 22,
        height: 22,
        borderRadius: 8,
        backgroundColor: "#FFFFFF",
        padding: 2,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 4,
    },
    appIconImage: {
        width: "100%",
        height: "100%",
        borderRadius: 6,
        objectFit: "cover",
    },
});
