import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    Platform,
    KeyboardAvoidingView,
    Alert,
    ActivityIndicator,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { http } from "../../../shared/services/api/client";
import { RootStackParamList } from "../../../app/navigation/types/RootStackParamList";

type AddNoteScreenRouteProp = RouteProp<RootStackParamList, "AddNote">;

export default function AddNoteScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const route = useRoute<AddNoteScreenRouteProp>();
    const insets = useSafeAreaInsets();

    const { contactId, email: initialEmail, fullName } = route.params ?? {};

    console.log("[AddNote] Route params:", JSON.stringify(route.params));

    const [title, setTitle] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [submitting, setSubmitting] = React.useState(false);

    const handleSubmit = React.useCallback(async () => {
        if (submitting) return;
        if (!contactId) {
            Alert.alert("Lỗi", "Không xác định được liên hệ.");
            return;
        }
        if (!description.trim()) {
            Alert.alert("Lỗi", "Vui lòng nhập nội dung ghi chú.");
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                contactId: Number(contactId),
                email: initialEmail || null,
                title: title.trim() || null,
                description: description.trim(),
            };

            console.log("[AddNote] Payload to send:", JSON.stringify(payload));
            console.log("[AddNote] contactId type:", typeof contactId, "value:", contactId);
            console.log("[AddNote] description:", description);

            const response = await http.post("/api/crm/note/create", payload, {
                headers: {
                    "Content-Type": "application/json",
                },
            });

            console.log("[AddNote] Response:", response.data);

            if (response.data?.code === 200 || response.data?.code === 0 || response.status === 200 || response.status === 201) {
                Alert.alert("Thành công", "Ghi chú đã được thêm.", [
                    {
                        text: "OK",
                        onPress: () => navigation.goBack(),
                    },
                ]);
            } else {
                throw new Error(response.data?.message || "Không thể thêm ghi chú.");
            }
        } catch (error: any) {
            console.log("[AddNote] Error:", JSON.stringify(error));
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Đã xảy ra lỗi khi thêm ghi chú.";
            Alert.alert("Lỗi", message);
        } finally {
            setSubmitting(false);
        }
    }, [submitting, contactId, initialEmail, title, description, navigation]);

    return (
        <View style={styles.screen}>
            <LinearGradient
                colors={["#4F46E5", "#7C3AED"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerGradient}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <View style={styles.headerRow}>
                        <Pressable
                            onPress={() => navigation.goBack()}
                            style={({ pressed }) => [
                                styles.backBtn,
                                pressed && { opacity: 0.8 },
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel="Quay lại"
                        >
                            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
                        </Pressable>

                        <Text style={styles.headerTitle}>Thêm ghi chú</Text>

                        <View style={styles.headerRight} />
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <KeyboardAvoidingView
                style={styles.keyboardView}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={0}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: insets.bottom + 24 },
                    ]}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {fullName ? (
                        <View style={styles.contactInfoCard}>
                            <View style={styles.contactIconWrap}>
                                <Ionicons name="person" size={20} color="#4F46E5" />
                            </View>
                            <View style={styles.contactDetails}>
                                <Text style={styles.contactLabel}>Liên hệ</Text>
                                <Text style={styles.contactName}>{fullName}</Text>
                            </View>
                        </View>
                    ) : null}

                    <View style={styles.formSection}>
                        <Text style={styles.label}>Tiêu đề ghi chú</Text>
                        <View style={styles.inputWrap}>
                            <TextInput
                                value={title}
                                onChangeText={setTitle}
                                placeholder="Nhập tiêu đề ghi chú..."
                                placeholderTextColor="rgba(17,24,39,0.35)"
                                style={styles.input}
                                maxLength={255}
                                returnKeyType="next"
                                autoFocus
                            />
                        </View>
                    </View>

                    <View style={styles.formSection}>
                        <Text style={styles.label}>Nội dung ghi chú</Text>
                        <View style={[styles.inputWrap, styles.textAreaWrap]}>
                            <TextInput
                                value={description}
                                onChangeText={setDescription}
                                placeholder="Nhập nội dung ghi chú..."
                                placeholderTextColor="rgba(17,24,39,0.35)"
                                style={styles.textArea}
                                multiline
                                textAlignVertical="top"
                                maxLength={5000}
                            />
                        </View>
                        <Text style={styles.charCount}>
                            {description.length}/5000 ký tự
                        </Text>
                    </View>
                </ScrollView>

                <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
                    <Pressable
                        onPress={() => navigation.goBack()}
                        style={({ pressed }) => [
                            styles.cancelBtn,
                            pressed && { opacity: 0.8 },
                        ]}
                        disabled={submitting}
                    >
                        <Text style={styles.cancelBtnText}>Huỷ</Text>
                    </Pressable>

                    <Pressable
                        onPress={handleSubmit}
                        style={({ pressed }) => [
                            styles.submitBtn,
                            submitting && styles.submitBtnDisabled,
                            pressed && !submitting && { opacity: 0.85 },
                        ]}
                        disabled={submitting}
                    >
                        {submitting ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.submitBtnText}>
                                Lưu ghi chú
                            </Text>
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
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        overflow: "hidden",
    },

    headerRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 8,
        paddingVertical: 10,
    },

    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    headerTitle: {
        fontSize: 17,
        fontWeight: "800",
        color: "#FFFFFF",
        textAlign: "center",
    },

    headerRight: {
        width: 38,
    },

    keyboardView: {
        flex: 1,
    },

    scrollView: {
        flex: 1,
    },

    scrollContent: {
        padding: 16,
    },

    contactInfoCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 14,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "rgba(79,70,229,0.12)",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },

    contactIconWrap: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: "#EEF2FF",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
    },

    contactDetails: {
        flex: 1,
    },

    contactLabel: {
        fontSize: 12,
        color: "rgba(17,24,39,0.55)",
        fontWeight: "600",
        marginBottom: 2,
    },

    contactName: {
        fontSize: 15,
        fontWeight: "800",
        color: "#111827",
    },

    formSection: {
        marginBottom: 20,
    },

    label: {
        fontSize: 13,
        fontWeight: "800",
        color: "#334155",
        marginBottom: 8,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },

    inputWrap: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(17,24,39,0.08)",
        overflow: "hidden",
    },

    input: {
        minHeight: 52,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: "#111827",
    },

    textAreaWrap: {
        minHeight: 160,
    },

    textArea: {
        minHeight: 160,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: "#111827",
        lineHeight: 22,
    },

    charCount: {
        fontSize: 12,
        color: "rgba(17,24,39,0.45)",
        marginTop: 6,
        textAlign: "right",
    },

    bottomBar: {
        flexDirection: "row",
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 12,
        backgroundColor: "#FFFFFF",
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: "rgba(17,24,39,0.08)",
    },

    cancelBtn: {
        flex: 1,
        height: 50,
        borderRadius: 14,
        backgroundColor: "#F1F5F9",
        alignItems: "center",
        justifyContent: "center",
    },

    cancelBtnText: {
        fontSize: 15,
        fontWeight: "800",
        color: "#475569",
    },

    submitBtn: {
        flex: 2,
        height: 50,
        borderRadius: 14,
        backgroundColor: "#4F46E5",
        alignItems: "center",
        justifyContent: "center",
    },

    submitBtnDisabled: {
        backgroundColor: "#C7D2FE",
    },

    submitBtnText: {
        fontSize: 15,
        fontWeight: "800",
        color: "#FFFFFF",
    },

    submitBtnTextDisabled: {
        color: "rgba(255,255,255,0.65)",
    },
});
