import React from "react";
import {
    Modal,
    StyleSheet,
    Text,
    View,
    Pressable,
    Platform,
    TouchableOpacity,
    TextInput,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { gradients } from "../../../theme/gradients";


type DialogButton = {
    text: string;
    variant?: "default" | "primary" | "danger";
    onPress?: () => void;
};

type DialogOptions = {
    title?: string;
    message?: string;
    icon?: "info" | "success" | "warning" | "danger" | "question";
    buttons?: DialogButton[];
    dismissable?: boolean;
    // Prompt state
    isPrompt?: boolean;
    promptValue?: string;
    promptError?: string | null;
    onPromptChange?: (text: string) => void;
    onPromptSubmit?: () => void;
    placeholder?: string;
    inputValidator?: (value: string) => string | null;
};

type PromptOptions = {
    title?: string;
    message?: string;
    placeholder?: string;
    initialValue?: string;
    okText?: string;
    cancelText?: string;
    inputValidator?: (value: string) => string | null;
};

type DialogContextValue = {
    alert: (opts: Omit<DialogOptions, "buttons"> & { okText?: string }) => Promise<void>;
    confirm: (
        opts: Omit<DialogOptions, "buttons"> & {
            okText?: string;
            cancelText?: string;
            danger?: boolean;
        }
    ) => Promise<boolean>;
    prompt: (opts: PromptOptions) => Promise<string | null>;
    show: (opts: DialogOptions) => void;
    hide: () => void;
};

const DialogContext = React.createContext<DialogContextValue | null>(null);

export function useDialog() {
    const ctx = React.useContext(DialogContext);
    if (!ctx) throw new Error("useDialog must be used within DialogProvider");
    return ctx;
}

function iconMeta(kind: DialogOptions["icon"]) {
    switch (kind) {
        case "success":
            return { name: "checkmark-circle", color: "#16A34A" };
        case "warning":
            return { name: "warning", color: "#F59E0B" };
        case "danger":
            return { name: "close-circle", color: "#DC2626" };
        case "question":
            return { name: "help-circle", color: "#2563EB" };
        case "info":
        default:
            return { name: "information-circle", color: "#4F46E5" };
    }
}

function PromptContent({
    value,
    error,
    placeholder,
    onChange,
    onSubmit,
}: {
    value: string;
    error: string | null;
    placeholder?: string;
    onChange: (text: string) => void;
    onSubmit: () => void;
}) {
    return (
        <View>
            <TextInput
                style={[styles.promptInput, error && styles.promptInputError]}
                placeholder={placeholder}
                placeholderTextColor="rgba(17,24,39,0.35)"
                value={value}
                onChangeText={onChange}
                autoFocus
                onSubmitEditing={onSubmit}
            />
            {!!error && <Text style={styles.promptError}>{error}</Text>}
        </View>
    );
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
    const [visible, setVisible] = React.useState(false);
    const [opts, setOpts] = React.useState<DialogOptions>({});

    // Prompt state
    const [promptValue, setPromptValue] = React.useState("");
    const [promptError, setPromptError] = React.useState<string | null>(null);
    const promptValueRef = React.useRef("");
    const promptValidatorRef = React.useRef<((v: string) => string | null) | null>(null);

    const resolverRef = React.useRef<((v: any) => void) | null>(null);

    const hide = React.useCallback(() => {
        setVisible(false);
        setOpts({});
        setPromptValue("");
        setPromptError(null);
        promptValueRef.current = "";
        promptValidatorRef.current = null;
        resolverRef.current = null;
    }, []);

    const show = React.useCallback((next: DialogOptions) => {
        setOpts(next);
        setVisible(true);
    }, []);

    const alert = React.useCallback(
        (o: Omit<DialogOptions, "buttons"> & { okText?: string }) => {
            return new Promise<void>((resolve) => {
                resolverRef.current = resolve;
                show({
                    title: o.title ?? "Thông báo",
                    message: o.message ?? "",
                    icon: o.icon ?? "info",
                    dismissable: o.dismissable ?? true,
                    buttons: [
                        {
                            text: o.okText ?? "OK",
                            variant: "primary",
                            onPress: () => {
                                hide();
                                resolve();
                            },
                        },
                    ],
                });
            });
        },
        [hide, show]
    );

    const confirm = React.useCallback(
        (
            o: Omit<DialogOptions, "buttons"> & {
                okText?: string;
                cancelText?: string;
                danger?: boolean;
            }
        ) => {
            return new Promise<boolean>((resolve) => {
                resolverRef.current = resolve;
                show({
                    title: o.title ?? "Xác nhận",
                    message: o.message ?? "",
                    icon: o.danger ? "danger" : (o.icon ?? "question"),
                    dismissable: o.dismissable ?? true,
                    buttons: [
                        {
                            text: o.cancelText ?? "Huỷ",
                            variant: "default",
                            onPress: () => {
                                hide();
                                resolve(false);
                            },
                        },
                        {
                            text: o.okText ?? "Đồng ý",
                            variant: o.danger ? "danger" : "primary",
                            onPress: () => {
                                hide();
                                resolve(true);
                            },
                        },
                    ],
                });
            });
        },
        [hide, show]
    );

    const onRequestClose = React.useCallback(() => {
        if (!(opts.dismissable ?? true)) return;

        setVisible(false);

        // nếu đang confirm mà user đóng bằng back/outside => resolve false
        if (resolverRef.current) resolverRef.current(false);
        resolverRef.current = null;

        setOpts({});
        setPromptValue("");
        setPromptError(null);
        promptValueRef.current = "";
        promptValidatorRef.current = null;
    }, [opts.dismissable]);

    const prompt = React.useCallback(
        (o: PromptOptions) => {
            return new Promise<string | null>((resolve) => {
                resolverRef.current = resolve;
                promptValidatorRef.current = o.inputValidator ?? null;

                const initialVal = o.initialValue ?? "";
                promptValueRef.current = initialVal;
                setPromptValue(initialVal);
                setPromptError(null);

                show({
                    title: o.title ?? "Nhập thông tin",
                    icon: "info",
                    dismissable: false,
                    isPrompt: true,
                    placeholder: o.placeholder,
                    inputValidator: o.inputValidator,
                    buttons: [
                        {
                            text: o.cancelText ?? "Huỷ",
                            variant: "default",
                            onPress: () => {
                                hide();
                                resolve(null);
                            },
                        },
                        {
                            text: o.okText ?? "Xác nhận",
                            variant: "primary",
                            onPress: () => {
                                const trimmed = promptValueRef.current.trim();
                                if (promptValidatorRef.current) {
                                    const error = promptValidatorRef.current(trimmed);
                                    if (error) {
                                        setPromptError(error);
                                        return;
                                    }
                                }
                                hide();
                                resolve(trimmed);
                            },
                        },
                    ],
                });
            });
        },
        [hide, show]
    );

    const handlePromptChange = React.useCallback((text: string) => {
        promptValueRef.current = text;
        setPromptValue(text);
        setPromptError(null);
    }, []);

    const value = React.useMemo(
        () => ({ alert, confirm, prompt, show, hide }),
        [alert, confirm, prompt, show, hide]
    );

    const buttons = opts.buttons ?? [];
    const meta = iconMeta(opts.icon);

    return (
        <DialogContext.Provider value={value}>
            {children}

            <Modal
                transparent
                visible={visible}
                animationType="fade"
                onRequestClose={onRequestClose}
            >
                <Pressable style={styles.overlay} onPress={onRequestClose} />

                <View style={styles.centerWrap} pointerEvents="box-none">
                    <View style={styles.card}>
                        {/* Header gradient */}
                        <LinearGradient
                            colors={gradients.primaryVertical.colors}
                            start={gradients.primaryVertical.start}
                            end={gradients.primaryVertical.end}
                            style={styles.gradientHeader}
                        >
                            <View style={styles.iconWrap}>
                                <Ionicons name={meta.name as any} size={22} color={meta.color} />
                            </View>

                            <View style={{ flex: 1 }}>
                                {!!opts.title && (
                                    <Text style={styles.title} numberOfLines={2}>
                                        {opts.title}
                                    </Text>
                                )}
                            </View>

                            {/* close */}
                            {(opts.dismissable ?? true) && (
                                <TouchableOpacity onPress={onRequestClose} style={styles.closeBtn}>
                                    <Ionicons name="close" size={18} color="rgba(255,255,255,0.92)" />
                                </TouchableOpacity>
                            )}
                        </LinearGradient>

                        {/* Body */}
                        <View style={styles.body}>
                            {opts.isPrompt ? (
                                <>
                                    {!!opts.message && <Text style={styles.message}>{opts.message}</Text>}
                                    <PromptContent
                                        value={promptValue}
                                        error={promptError}
                                        placeholder={opts.placeholder}
                                        onChange={handlePromptChange}
                                        onSubmit={() => {
                                            const okBtn = buttons.find((b) => b.variant === "primary");
                                            okBtn?.onPress?.();
                                        }}
                                    />
                                </>
                            ) : (
                                !!opts.message && <Text style={styles.message}>{opts.message}</Text>
                            )}

                            <View style={styles.actions}>
                                {buttons.map((b, idx) => (
                                    <TouchableOpacity
                                        key={idx}
                                        activeOpacity={0.9}
                                        onPress={b.onPress}
                                        style={[
                                            styles.btn,
                                            b.variant === "primary" && styles.btnPrimary,
                                            b.variant === "danger" && styles.btnDanger,
                                            idx > 0 && { marginLeft: 10 },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.btnText,
                                                (b.variant === "primary" || b.variant === "danger") && styles.btnTextOn,
                                            ]}
                                        >
                                            {b.text}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>
        </DialogContext.Provider>
    );
}

// giữ skeleton cũ nếu bạn muốn import default
export default function DialogComponent() {
    return null;
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(0,0,0,0.45)",
    },

    centerWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 18,
    },

    card: {
        width: "100%",
        maxWidth: 420,
        borderRadius: 18,
        overflow: "hidden",
        backgroundColor: "#FFFFFF",
        ...Platform.select({
            ios: {
                shadowColor: "#000",
                shadowOpacity: 0.22,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 12 },
            },
            android: { elevation: 9 },
        }),
    },

    gradientHeader: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },

    iconWrap: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    title: {
        fontSize: 15,
        fontWeight: "800",
        color: "#FFFFFF",
    },

    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    body: {
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 14,
    },

    message: {
        fontSize: 13,
        lineHeight: 18,
        color: "rgba(17,24,39,0.75)",
    },

    actions: {
        marginTop: 14,
        flexDirection: "row",
        justifyContent: "flex-end",
    },

    btn: {
        minWidth: 92,
        height: 40,
        borderRadius: 12,
        paddingHorizontal: 14,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFFFFF",
    },

    btnPrimary: {
        backgroundColor: "#111827",
        borderColor: "#111827",
    },

    btnDanger: {
        backgroundColor: "#DC2626",
        borderColor: "#DC2626",
    },

    btnText: {
        fontSize: 13,
        fontWeight: "800",
        color: "#111827",
    },

    btnTextOn: {
        color: "#FFFFFF",
    },

    promptInput: {
        marginTop: 10,
        height: 44,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 10,
        paddingHorizontal: 12,
        fontSize: 14,
        color: "#111827",
        backgroundColor: "#FAFAFA",
    },

    promptInputError: {
        borderColor: "#DC2626",
        backgroundColor: "#FEF2F2",
    },

    promptError: {
        marginTop: 6,
        fontSize: 12,
        color: "#DC2626",
    },
});
