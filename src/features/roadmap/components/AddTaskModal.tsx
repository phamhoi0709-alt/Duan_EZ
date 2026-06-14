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
    Modal,
    TouchableOpacity,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import DateTimePicker from "@react-native-community/datetimepicker";
import { http } from "../../../shared/services/api/client";
import { fetchContactTasks } from "../api/contactApi";
import { useTaskReminder } from "../../../shared/notifications/useTaskReminder.hook";

interface AddTaskModalProps {
    visible: boolean;
    onClose: () => void;
    contactId: number | undefined;
    email?: string | null;
    fullName?: string | null;
    onSuccess?: () => void;
}

export default function AddTaskModal({
    visible,
    onClose,
    contactId,
    email,
    fullName,
    onSuccess,
}: AddTaskModalProps) {
    const [title, setTitle] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [dueDate, setDueDate] = React.useState<Date>(() => getDefaultDueDate());
    const [showDatePicker, setShowDatePicker] = React.useState(false);
    const [showTimePicker, setShowTimePicker] = React.useState(false);
    const [submitting, setSubmitting] = React.useState(false);

    const { schedule } = useTaskReminder();

    // Reset dueDate when modal opens
    React.useEffect(() => {
        if (visible) {
            setDueDate(getDefaultDueDate());
            setTitle("");
            setDescription("");
        }
    }, [visible]);

    function getDefaultDueDate() {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 30);
        return now;
    }

    const formatDate = (date: Date | null) => {
        if (!date) return "__/__/____";
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const formatTime = (date: Date | null) => {
        if (!date) return "__:__";
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        return `${hours}:${minutes}`;
    };

    const formatISODateTime = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        if (Platform.OS === "android") {
            setShowDatePicker(false);
        }
        if (selectedDate) {
            const newDate = new Date(selectedDate);
            // Preserve time from current dueDate
            newDate.setHours(dueDate.getHours());
            newDate.setMinutes(dueDate.getMinutes());
            setDueDate(newDate);
            if (Platform.OS === "ios") {
                setShowDatePicker(false);
            }
        }
    };

    const handleTimeChange = (event: any, selectedTime?: Date) => {
        if (Platform.OS === "android") {
            setShowTimePicker(false);
        }
        if (selectedTime) {
            const newDate = new Date(dueDate);
            newDate.setHours(selectedTime.getHours());
            newDate.setMinutes(selectedTime.getMinutes());
            setDueDate(newDate);
            if (Platform.OS === "ios") {
                setShowTimePicker(false);
            }
        }
    };

    const handleResetTime = () => {
        // Reset to default: 30 min from now
        const now = new Date();
        now.setMinutes(now.getMinutes() + 30);
        setDueDate(now);
    };

    const handleSubmit = React.useCallback(async () => {
        if (submitting) return;
        if (!contactId) {
            Alert.alert("Lỗi", "Không xác định được liên hệ.");
            return;
        }
        if (!description.trim()) {
            Alert.alert("Lỗi", "Vui lòng nhập nội dung công việc.");
            return;
        }

        setSubmitting(true);

        try {
            const payload: Record<string, any> = {
                contactId: Number(contactId),
                email: email || undefined,
                title: title.trim() || undefined,
                description: `<p>${description.trim()}</p>`,
                time: formatISODateTime(dueDate),
            };

            console.log("[AddTask] === PAYLOAD ===");
            console.log(JSON.stringify(payload, null, 2));

            const response = await http.post("/api/crm/task/create", payload, {
                headers: {
                    "Content-Type": "application/json",
                },
            }).catch((err) => {
                console.log("[AddTask] === ERROR RESPONSE ===");
                console.log("Status:", err.response?.status);
                console.log("Data:", JSON.stringify(err.response?.data, null, 2));
                throw err;
            });

            console.log("[AddTask] === API RESPONSE ===");
            console.log("Status:", response.status);
            console.log("Data:", JSON.stringify(response.data, null, 2));

            const isSuccess =
                response.data?.code === 200 ||
                response.data?.code === 0 ||
                response.status === 200 ||
                response.status === 201;

            if (isSuccess) {
                console.log("[AddTask] Task creation API succeeded, finding task ID...");

                // Fetch latest task to get its ID
                let taskId: number | undefined;
                try {
                    const tasksResponse = await fetchContactTasks({
                        email: email || "",
                        page: 1,
                        pageSize: 1,
                    });
                    
                    // Get the first (latest) task
                    const latestTask = tasksResponse.list[0];
                    if (latestTask) {
                        taskId = latestTask.id;
                        console.log("[AddTask] Found latest task ID:", taskId);
                    }
                } catch (fetchError) {
                    console.warn("[AddTask] Failed to fetch latest task:", fetchError);
                }

                // Schedule reminders if we have task ID
                if (taskId) {
                    console.log("[AddTask] Calling schedule for task:", taskId);
                    try {
                        const result = await schedule(
                            {
                                taskId,
                                title: title.trim() || "Công việc",
                                description: description.trim(),
                                contactName: fullName || undefined,
                                contactId: contactId,
                            },
                            formatISODateTime(dueDate)
                        );
                        console.log("[AddTask] Schedule result:", result);
                        console.log("[AddTask] Task reminders scheduled successfully");
                    } catch (reminderError) {
                        console.warn("[AddTask] Failed to schedule reminders:", reminderError);
                        // Don't block the success flow for reminder failure
                    }
                } else {
                    console.warn("[AddTask] No taskId found, skipping reminder scheduling");
                }

                Alert.alert("Thành công", "Công việc đã được thêm.", [
                    {
                        text: "OK",
                        onPress: () => {
                            onSuccess?.();
                            onClose();
                        },
                    },
                ]);
            } else {
                throw new Error(response.data?.message || "Không thể thêm công việc.");
            }
        } catch (error: any) {
            console.log("[AddTask] Error:", JSON.stringify(error));
            const message =
                error?.response?.data?.message ||
                error?.message ||
                "Đã xảy ra lỗi khi thêm công việc.";
            Alert.alert("Lỗi", message);
        } finally {
            setSubmitting(false);
        }
    }, [submitting, contactId, email, title, description, dueDate, onClose, onSuccess, schedule, fullName]);

    const handleClose = () => {
        if (!submitting) {
            setShowDatePicker(false);
            setShowTimePicker(false);
            onClose();
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={handleClose}
        >
            <View style={styles.screen}>
                <LinearGradient
                    colors={["#059669", "#10B981"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.headerGradient}
                >
                    <View style={styles.headerRow}>
                        <Pressable
                            onPress={handleClose}
                            style={({ pressed }) => [
                                styles.backBtn,
                                pressed && { opacity: 0.8 },
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel="Đóng"
                        >
                            <Ionicons name="close" size={22} color="#FFFFFF" />
                        </Pressable>

                        <Text style={styles.headerTitle}>Thêm công việc</Text>

                        <View style={styles.headerRight} />
                    </View>
                </LinearGradient>

                <KeyboardAvoidingView
                    style={styles.keyboardView}
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    keyboardVerticalOffset={0}
                >
                    <ScrollView
                        style={styles.scrollView}
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {fullName ? (
                            <View style={styles.contactInfoCard}>
                                <View style={styles.contactIconWrap}>
                                    <Ionicons name="person" size={20} color="#059669" />
                                </View>
                                <View style={styles.contactDetails}>
                                    <Text style={styles.contactLabel}>Liên hệ</Text>
                                    <Text style={styles.contactName}>{fullName}</Text>
                                </View>
                            </View>
                        ) : null}

                        <View style={styles.formSection}>
                            <Text style={styles.label}>Tiêu đề công việc</Text>
                            <View style={styles.inputWrap}>
                                <TextInput
                                    value={title}
                                    onChangeText={setTitle}
                                    placeholder="Nhập tiêu đề công việc..."
                                    placeholderTextColor="rgba(17,24,39,0.35)"
                                    style={styles.input}
                                    maxLength={255}
                                    returnKeyType="next"
                                />
                            </View>
                        </View>

                        <View style={styles.formSection}>
                            <Text style={styles.label}>Thời gian thực hiện</Text>
                            <View style={styles.dateTimeRow}>
                                <TouchableOpacity
                                    style={styles.dateTimeBtn}
                                    onPress={() => setShowDatePicker(true)}
                                >
                                    <Ionicons name="calendar-outline" size={20} color="#059669" />
                                    <Text style={styles.dateTimeText}>
                                        {formatDate(dueDate)}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.dateTimeBtn}
                                    onPress={() => setShowTimePicker(true)}
                                >
                                    <Ionicons name="time-outline" size={20} color="#059669" />
                                    <Text style={styles.dateTimeText}>
                                        {formatTime(dueDate)}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.resetDateBtn}
                                    onPress={handleResetTime}
                                >
                                    <Ionicons name="refresh" size={20} color="#059669" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.formSection}>
                            <Text style={styles.label}>Nội dung công việc</Text>
                            <View style={[styles.inputWrap, styles.textAreaWrap]}>
                                <TextInput
                                    value={description}
                                    onChangeText={setDescription}
                                    placeholder="Nhập nội dung công việc..."
                                    placeholderTextColor="rgba(17,24,39,0.35)"
                                    style={styles.textArea}
                                    multiline
                                    textAlignVertical="top"
                                    maxLength={5000}
                                    autoFocus
                                />
                            </View>
                            <Text style={styles.charCount}>
                                {description.length}/5000 ký tự
                            </Text>
                        </View>
                    </ScrollView>

                    {/* Date Picker */}
                    {showDatePicker && (
                        <DateTimePicker
                            value={dueDate || new Date()}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            onChange={handleDateChange}
                            minimumDate={new Date()}
                        />
                    )}

                    {/* Time Picker */}
                    {showTimePicker && (
                        <DateTimePicker
                            value={dueDate || new Date()}
                            mode="time"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            onChange={handleTimeChange}
                        />
                    )}

                    <View style={styles.bottomBar}>
                        <Pressable
                            onPress={handleClose}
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
                                    Lưu công việc
                                </Text>
                            )}
                        </Pressable>
                    </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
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
        borderColor: "rgba(5,150,105,0.12)",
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
        backgroundColor: "#D1FAE5",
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

    dateTimeRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },

    dateTimeBtn: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(5,150,105,0.2)",
        paddingVertical: 14,
        paddingHorizontal: 12,
        gap: 8,
    },

    dateTimeText: {
        fontSize: 15,
        color: "#111827",
        fontWeight: "500",
    },

    removeDateBtn: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: "#FEE2E2",
        alignItems: "center",
        justifyContent: "center",
    },

    resetDateBtn: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: "#D1FAE5",
        alignItems: "center",
        justifyContent: "center",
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
        paddingVertical: 12,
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
        backgroundColor: "#059669",
        alignItems: "center",
        justifyContent: "center",
    },

    submitBtnDisabled: {
        backgroundColor: "#A7F3D0",
    },

    submitBtnText: {
        fontSize: 15,
        fontWeight: "800",
        color: "#FFFFFF",
    },
});
