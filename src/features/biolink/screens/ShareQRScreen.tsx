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
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import QRCode from "react-native-qrcode-svg";
import Clipboard from "@react-native-clipboard/clipboard";
import LinearGradient from "react-native-linear-gradient";

import { gradients } from "../../../shared/theme/gradients";

type ShareQRScreenProps = {
    visible: boolean;
    onClose: () => void;
    currentUrl: string;
    bioLinkTitle?: string;
};

export const ShareQRScreen: React.FC<ShareQRScreenProps> = ({
    visible,
    onClose,
    currentUrl,
    bioLinkTitle,
}) => {
    const handleCopyLink = React.useCallback(() => {
        Clipboard.setString(currentUrl);
        // Toast notification would go here
    }, [currentUrl]);

    const handleShareQR = React.useCallback(async () => {
        if (!currentUrl) return;
        try {
            await Share.share({
                message: `Quét mã QR để truy cập:\n${currentUrl}`,
                url: currentUrl,
                title: "Chia sẻ mã QR",
            });
        } catch (e) {
            console.log("Share QR error", e);
        }
    }, [currentUrl]);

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
                <View style={styles.card}>
                    <TouchableOpacity
                        style={styles.closeBtn}
                        onPress={onClose}
                    >
                        <Ionicons name="close" size={24} color="#374151" />
                    </TouchableOpacity>

                    <View style={styles.iconWrap}>
                        <LinearGradient
                            colors={gradients.primaryVertical.colors}
                            start={gradients.primaryVertical.start}
                            end={gradients.primaryVertical.end}
                            style={styles.iconBg}
                        >
                            <Ionicons name="qr-code-outline" size={28} color="#FFFFFF" />
                        </LinearGradient>
                    </View>

                    <Text style={styles.title}>Mã QR của bạn</Text>
                    <Text style={styles.subtitle}>
                        Quét mã để truy cập trang Bio{bioLinkTitle ? ` "${bioLinkTitle}"` : ""}
                    </Text>

                    {currentUrl ? (
                        <View style={styles.qrSvgWrap}>
                            <QRCode
                                value={currentUrl}
                                size={200}
                                backgroundColor="#ffffff"
                                color="#111111"
                            />
                        </View>
                    ) : (
                        <View style={styles.qrPlaceholder}>
                            <Ionicons name="link-outline" size={48} color="#D1D5DB" />
                            <Text style={styles.placeholderText}>Chưa có link</Text>
                        </View>
                    )}

                    <Text style={styles.urlText} numberOfLines={2}>
                        {currentUrl || "https://ezsharing.vn/link/your-slug"}
                    </Text>

                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handleCopyLink}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: "#E6EBFF" }]}>
                                <Ionicons name="copy-outline" size={20} color="#4F46E5" />
                            </View>
                            <Text style={styles.actionLabel}>Sao chép</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handleShareQR}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: "#DCFCE7" }]}>
                                <Ionicons name="share-social-outline" size={20} color="#16A34A" />
                            </View>
                            <Text style={styles.actionLabel}>Chia sẻ</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handleOpenUrl}
                        >
                            <View style={[styles.actionIcon, { backgroundColor: "#FEE2E2" }]}>
                                <Ionicons name="globe-outline" size={20} color="#DC2626" />
                            </View>
                            <Text style={styles.actionLabel}>Mở link</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.tips}>
                        <View style={styles.tipRow}>
                            <Ionicons name="information-circle-outline" size={16} color="#6B7280" />
                            <Text style={styles.tipText}>
                                Bạn có thể in mã QR này để dán ở cửa hàng, card visit, hoặc poster
                            </Text>
                        </View>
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
    card: {
        backgroundColor: "#ffffff",
        borderRadius: 20,
        padding: 24,
        width: "100%",
        maxWidth: 340,
        alignItems: "center",
    },
    closeBtn: {
        position: "absolute",
        top: 14,
        right: 14,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    iconWrap: {
        marginTop: 8,
        marginBottom: 12,
    },
    iconBg: {
        width: 56,
        height: 56,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 13,
        color: "#6B7280",
        marginBottom: 20,
        textAlign: "center",
    },
    qrSvgWrap: {
        backgroundColor: "#ffffff",
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        marginBottom: 16,
    },
    qrPlaceholder: {
        width: 200,
        height: 200,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#F9FAFB",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    placeholderText: {
        marginTop: 8,
        fontSize: 13,
        color: "#9CA3AF",
    },
    urlText: {
        fontSize: 13,
        color: "#374151",
        textAlign: "center",
        marginBottom: 20,
        paddingHorizontal: 8,
    },
    actions: {
        flexDirection: "row",
        justifyContent: "space-around",
        width: "100%",
        marginBottom: 16,
    },
    actionBtn: {
        alignItems: "center",
    },
    actionIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 6,
    },
    actionLabel: {
        fontSize: 12,
        fontWeight: "600",
        color: "#374151",
    },
    tips: {
        backgroundColor: "#F9FAFB",
        borderRadius: 10,
        padding: 12,
        width: "100%",
    },
    tipRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 8,
    },
    tipText: {
        flex: 1,
        fontSize: 12,
        color: "#6B7280",
        lineHeight: 18,
    },
});

export default ShareQRScreen;
