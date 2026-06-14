import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    Pressable,
    Modal,
    TouchableOpacity,
    Share,
    Linking,
    Alert,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import Clipboard from "@react-native-clipboard/clipboard";

type ShareFollowerScreenProps = {
    visible: boolean;
    onClose: () => void;
    currentUrl: string;
    bioLinkTitle: string;
};

export const ShareFollowerScreen: React.FC<ShareFollowerScreenProps> = ({
    visible,
    onClose,
    currentUrl,
    bioLinkTitle,
}) => {
    const handleCopyLink = React.useCallback(() => {
        Clipboard.setString(currentUrl);
        Alert.alert("Đã sao chép", "Link đã được copy vào clipboard");
    }, [currentUrl]);

    const handleShare = React.useCallback(async () => {
        try {
            await Share.share({
                message: `${bioLinkTitle}\n${currentUrl}`,
                url: currentUrl,
                title: bioLinkTitle,
            });
        } catch (e) {
            console.log("Share error", e);
        }
    }, [bioLinkTitle, currentUrl]);

    const handleOpenUrl = React.useCallback(() => {
        if (!currentUrl) return;
        Linking.openURL(currentUrl);
    }, [currentUrl]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={styles.card}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Chia sẻ với người theo dõi</Text>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close" size={20} color="#374151" />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.subtitle}>
                        Chia sẻ liên kết Bio của bạn trong bài đăng, Tweet hoặc tin nhắn
                    </Text>

                    <View style={styles.urlBox}>
                        <Text style={styles.urlText} numberOfLines={1}>
                            {currentUrl || "https://ezsharing.vn/link/your-slug"}
                        </Text>
                    </View>

                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handleCopyLink}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: "#E6EBFF" }]}>
                                <Ionicons name="copy-outline" size={22} color="#4F46E5" />
                            </View>
                            <Text style={styles.actionLabel}>Sao chép</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handleShare}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: "#DCFCE7" }]}>
                                <Ionicons name="share-social-outline" size={22} color="#16A34A" />
                            </View>
                            <Text style={styles.actionLabel}>Chia sẻ</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handleOpenUrl}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: "#FEE2E2" }]}>
                                <Ionicons name="globe-outline" size={22} color="#DC2626" />
                            </View>
                            <Text style={styles.actionLabel}>Mở link</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.tips}>
                        <Text style={styles.tipsTitle}>Mẹo chia sẻ hiệu quả:</Text>
                        <Text style={styles.tipText}>
                            • Chia sẻ trong bio của các mạng xã hội khác
                        </Text>
                        <Text style={styles.tipText}>
                            • Thêm vào chữ ký email
                        </Text>
                        <Text style={styles.tipText}>
                            • Gửi qua tin nhắn riêng cho bạn bè
                        </Text>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    card: {
        backgroundColor: "#ffffff",
        borderRadius: 20,
        padding: 24,
        width: "100%",
        maxWidth: 380,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    subtitle: {
        fontSize: 14,
        color: "#6B7280",
        marginBottom: 20,
        lineHeight: 20,
    },
    urlBox: {
        minHeight: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#F9FAFB",
        justifyContent: "center",
        paddingHorizontal: 14,
        marginBottom: 20,
    },
    urlText: {
        fontSize: 13,
        color: "#4B5563",
        fontWeight: "500",
    },
    actions: {
        flexDirection: "row",
        justifyContent: "space-around",
        marginBottom: 24,
    },
    actionBtn: {
        alignItems: "center",
    },
    actionIcon: {
        width: 56,
        height: 56,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },
    actionLabel: {
        fontSize: 13,
        fontWeight: "600",
        color: "#374151",
    },
    tips: {
        backgroundColor: "#F9FAFB",
        borderRadius: 12,
        padding: 16,
    },
    tipsTitle: {
        fontSize: 13,
        fontWeight: "700",
        color: "#374151",
        marginBottom: 8,
    },
    tipText: {
        fontSize: 12,
        color: "#6B7280",
        lineHeight: 20,
    },
});

export default ShareFollowerScreen;
