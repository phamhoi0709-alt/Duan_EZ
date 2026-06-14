import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    Pressable,
    Modal,
    TouchableOpacity,
    Linking,
    Alert,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import Clipboard from "@react-native-clipboard/clipboard";

export type Platform = {
    name: string;
    icon: string;
    color: string;
    instructions: string[];
    ctaUrl: string;
    hasWarning?: boolean;
    warningText?: string;
};

type GenericShareScreenProps = {
    visible: boolean;
    platform: Platform | null;
    currentUrl: string;
    onClose: () => void;
};

// Platform data for each social network
export const PLATFORMS: Platform[] = [
    {
        name: "Instagram",
        icon: "logo-instagram",
        color: "#E1306C",
        instructions: [
            "Sao chép URL EzLink của bạn",
            "Trên Instagram, đến trang cá nhân",
            "Nhấn chỉnh sửa trang cá nhân",
            'Dán link vào phần "Website"',
        ],
        ctaUrl: "https://www.instagram.com/",
    },
    {
        name: "TikTok",
        icon: "logo-tiktok",
        color: "#000000",
        instructions: [
            "Sao chép URL EzLink của bạn",
            "Trên TikTok, đến trang cá nhân",
            'Nhấn "Chỉnh sửa hồ sơ"',
            "Dán link vào ô Website, nhấn Lưu",
        ],
        ctaUrl: "https://www.tiktok.com/",
        hasWarning: true,
        warningText: "Cần tài khoản TikTok Business để thêm liên kết website",
    },
    {
        name: "YouTube",
        icon: "logo-youtube",
        color: "#FF0000",
        instructions: [
            "Sao chép URL EzLink của bạn",
            "Trên YouTube, vào trang cá nhân",
            "Nhấn tùy chỉnh kênh > Liên kết",
            "Dán link vào ô liên kết",
        ],
        ctaUrl: "https://www.youtube.com/",
    },
    {
        name: "Facebook",
        icon: "logo-facebook",
        color: "#1877F2",
        instructions: [
            "Sao chép URL EzLink của bạn",
            "Trên Facebook, vào trang Thông tin",
            'Nhấn "Liên hệ" > "Thêm website"',
            "Dán link vào ô website",
        ],
        ctaUrl: "https://www.facebook.com/",
    },
    {
        name: "Twitter/X",
        icon: "logo-twitter",
        color: "#1DA1F2",
        instructions: [
            "Sao chép URL EzLink của bạn",
            "Nhấn chỉnh sửa trang cá nhân",
            "Tìm phần Website",
            "Dán link vào ô website",
        ],
        ctaUrl: "https://www.twitter.com/",
    },
    {
        name: "LinkedIn",
        icon: "logo-linkedin",
        color: "#0A66C2",
        instructions: [
            "Sao chép URL EzLink của bạn",
            "Nhấn chỉnh sửa trang cá nhân",
            "Tìm phần Liên kết",
            "Dán link vào ô liên kết",
        ],
        ctaUrl: "https://www.linkedin.com/",
    },
];

export const GenericShareScreen: React.FC<GenericShareScreenProps> = ({
    visible,
    platform,
    currentUrl,
    onClose,
}) => {
    if (!platform) return null;

    const handleCopy = () => {
        Clipboard.setString(currentUrl || "");
        Alert.alert("Đã sao chép", "Link đã được copy vào clipboard");
    };

    const handleOpenPlatform = () => {
        Linking.openURL(platform.ctaUrl);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={styles.modal}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerLeft}>
                            <View style={[styles.icon, { backgroundColor: platform.color }]}>
                                <Ionicons name={platform.icon as any} size={18} color="#fff" />
                            </View>
                            <Text style={styles.title}>Chia sẻ lên {platform.name}</Text>
                        </View>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close" size={18} color="#666" />
                        </TouchableOpacity>
                    </View>

                    {/* Warning - Only for TikTok */}
                    {platform.hasWarning && (
                        <View style={styles.warning}>
                            <Ionicons name="information-circle" size={16} color="#FF9500" />
                            <Text style={styles.warningText}>{platform.warningText}</Text>
                        </View>
                    )}

                    {/* Steps */}
                    <View style={styles.stepsContainer}>
                        {platform.instructions.map((instruction, index) => (
                            <View key={index} style={styles.step}>
                                <View style={[styles.stepBadge, { backgroundColor: platform.color }]}>
                                    <Text style={styles.stepNumber}>{index + 1}</Text>
                                </View>
                                <Text style={styles.stepText}>{instruction}</Text>
                            </View>
                        ))}
                    </View>

                    {/* URL Box */}
                    <TouchableOpacity style={styles.urlBox} onPress={handleCopy}>
                        <Text style={styles.urlText} numberOfLines={1}>
                            {currentUrl || "https://ezsharing.vn/link/your-slug"}
                        </Text>
                        <Ionicons name="copy-outline" size={18} color={platform.color} />
                    </TouchableOpacity>

                    {/* CTA Button */}
                    <Pressable
                        style={[styles.ctaBtn, { backgroundColor: platform.color }]}
                        onPress={handleOpenPlatform}
                    >
                        <Text style={styles.ctaText}>Mở {platform.name}</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    modal: {
        backgroundColor: "#fff",
        borderRadius: 20,
        width: "100%",
        maxWidth: 360,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.25,
        shadowRadius: 40,
        elevation: 20,
    },

    // Header
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
    },
    headerLeft: {
        flexDirection: "row",
        alignItems: "center",
    },
    icon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 10,
    },
    title: {
        fontSize: 18,
        fontWeight: "700",
        color: "#1a1a1a",
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#f0f0f0",
        alignItems: "center",
        justifyContent: "center",
    },

    // Warning
    warning: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFF8E6",
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        marginBottom: 16,
        gap: 8,
    },
    warningText: {
        flex: 1,
        fontSize: 13,
        color: "#B35900",
        fontWeight: "500",
    },

    // Steps
    stepsContainer: {
        marginBottom: 16,
    },
    step: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
    },
    stepBadge: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    stepNumber: {
        fontSize: 12,
        fontWeight: "700",
        color: "#fff",
    },
    stepText: {
        flex: 1,
        fontSize: 14,
        color: "#333",
        lineHeight: 20,
    },

    // URL & CTA
    urlBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#f5f5f5",
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 12,
    },
    urlText: {
        flex: 1,
        fontSize: 13,
        color: "#333",
        fontWeight: "500",
        marginRight: 8,
    },
    ctaBtn: {
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: "center",
    },
    ctaText: {
        fontSize: 15,
        fontWeight: "700",
        color: "#fff",
    },
});

export default GenericShareScreen;
