import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    Pressable,
    Modal,
    TouchableOpacity,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";

import { PLATFORMS } from "./GenericShareScreen";

type PlatformSelectorProps = {
    visible: boolean;
    onClose: () => void;
    onSelectPlatform: (platform: typeof PLATFORMS[number]) => void;
};

export const PlatformSelector: React.FC<PlatformSelectorProps> = ({
    visible,
    onClose,
    onSelectPlatform,
}) => {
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
                        <Text style={styles.title}>Chọn nền tảng</Text>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close" size={22} color="#374151" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.grid}>
                        {PLATFORMS.map((platform) => (
                            <TouchableOpacity
                                key={platform.name}
                                style={styles.item}
                                onPress={() => onSelectPlatform(platform)}
                            >
                                <View
                                    style={[
                                        styles.iconWrap,
                                        { backgroundColor: platform.color },
                                    ]}
                                >
                                    <Ionicons
                                        name={platform.icon as any}
                                        size={26}
                                        color="#fff"
                                    />
                                </View>
                                <Text style={styles.name}>{platform.name}</Text>
                            </TouchableOpacity>
                        ))}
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
        padding: 20,
        width: "100%",
        maxWidth: 340,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center",
    },
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
    },
    item: {
        width: "30%",
        alignItems: "center",
        marginBottom: 16,
    },
    iconWrap: {
        width: 52,
        height: 52,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 6,
    },
    name: {
        fontSize: 12,
        fontWeight: "600",
        color: "#374151",
        textAlign: "center",
    },
});

export default PlatformSelector;
