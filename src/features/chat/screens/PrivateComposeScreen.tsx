import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    Image,
    Pressable,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { usePrivateComposeScreen } from "../hooks/usePrivateComposeScreen";

export default function PrivateComposeScreen() {
    const navigation = useNavigation();
    const vm = usePrivateComposeScreen();

    return (
        <View style={styles.screen}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.headerGradient}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        useGradient={false}
                        title="Nhắn tin riêng"
                        leftSlot={
                            <Pressable
                                onPress={() => navigation.goBack()}
                                style={styles.backBtn}
                            >
                                <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                            </Pressable>
                        }
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.profileCard}>
                <View style={styles.avatarWrap}>
                    {vm.avatarUrl ? (
                        <Image source={{ uri: vm.avatarUrl }} style={styles.avatar} />
                    ) : (
                        <View style={styles.avatarFallback}>
                            <Text style={styles.avatarFallbackText}>
                                {vm.fullName?.slice(0, 1)?.toUpperCase() || "U"}
                            </Text>
                        </View>
                    )}
                </View>

                <Text style={styles.name}>{vm.fullName}</Text>
                <Text style={styles.desc}>
                    Phòng chat riêng sẽ chỉ được tạo khi bạn gửi tin nhắn đầu tiên.
                </Text>
            </View>

            <View style={styles.emptyBody}>
                <Ionicons name="chatbubble-ellipses-outline" size={48} color="rgba(17,24,39,0.2)" />
                <Text style={styles.emptyTitle}>Bắt đầu cuộc trò chuyện</Text>
                <Text style={styles.emptyDesc}>
                    Gửi tin nhắn đầu tiên để tạo phòng chat riêng.
                </Text>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
            >
                <View style={styles.inputBar}>
                    <TextInput
                        style={styles.input}
                        placeholder="Nhập tin nhắn..."
                        placeholderTextColor="rgba(17,24,39,0.35)"
                        value={vm.text}
                        onChangeText={vm.setText}
                        editable={!vm.creatingRoom}
                        multiline
                    />

                    <Pressable
                        onPress={vm.handleSend}
                        disabled={vm.creatingRoom}
                        style={({ pressed }) => [
                            styles.sendBtn,
                            pressed && { opacity: 0.85 },
                            vm.creatingRoom && styles.sendBtnDisabled,
                        ]}
                    >
                        {vm.creatingRoom ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Ionicons name="send" size={18} color="#FFFFFF" />
                        )}
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: "#F3F4F6",
    },

    headerGradient: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    backBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    profileCard: {
        margin: 16,
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        padding: 16,
        alignItems: "center",
    },

    avatarWrap: {
        width: 72,
        height: 72,
        borderRadius: 36,
        overflow: "hidden",
        marginBottom: 12,
    },

    avatar: {
        width: "100%",
        height: "100%",
    },

    avatarFallback: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#EDE9FE",
    },

    avatarFallbackText: {
        fontSize: 24,
        fontWeight: "900",
        color: "#4F46E5",
    },

    name: {
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },

    desc: {
        marginTop: 8,
        fontSize: 13,
        lineHeight: 20,
        color: "rgba(17,24,39,0.55)",
        textAlign: "center",
    },

    emptyBody: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
    },

    emptyTitle: {
        marginTop: 12,
        fontSize: 18,
        fontWeight: "800",
        color: "#111827",
    },

    emptyDesc: {
        marginTop: 8,
        fontSize: 14,
        lineHeight: 22,
        textAlign: "center",
        color: "rgba(17,24,39,0.55)",
    },

    inputBar: {
        flexDirection: "row",
        alignItems: "flex-end",
        paddingHorizontal: 12,
        paddingTop: 12,
        paddingBottom: Platform.OS === "ios" ? 24 : 12,
        backgroundColor: "#FFFFFF",
        borderTopWidth: 1,
        borderTopColor: "rgba(17,24,39,0.06)",
    },

    input: {
        flex: 1,
        minHeight: 42,
        maxHeight: 110,
        borderRadius: 16,
        backgroundColor: "#F3F4F6",
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 14,
        color: "#111827",
    },

    sendBtn: {
        marginLeft: 10,
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#4F46E5",
    },

    sendBtnDisabled: {
        opacity: 0.7,
    },
});