import * as React from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    StyleSheet,
    Platform,
    NativeSyntheticEvent,
    PermissionsAndroid,
    Alert,
    Image,
    ScrollView,
    ActivityIndicator,
    Animated,
    Easing,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import type { ChatMessageUi } from "../types/chatUi.types";

type PickerAsset = {
    uri: string;
    fileName?: string;
    type?: string;
};

type VoiceDraft = {
    uri: string;
    durationMs: number;
    fileName?: string;
    mimeType?: string;
};

export type LinkDraftPayload = {
    url: string;
    text: string;
    title?: string;
    description?: string;
    domain?: string;
    thumbnail?: string | null;
    youtubeId?: string | null;
    sourceType?: "youtube" | "url";
};

type Props = {
    text: string;
    setText: (text: string) => void;
    onSend: () => Promise<boolean> | void;
    onSendImages?: (assets: PickerAsset[], caption?: string) => Promise<boolean> | void;
    onSendLink?: (payload: LinkDraftPayload) => Promise<boolean> | boolean | void;

    allowChat: boolean;
    replyTo?: ChatMessageUi | null;
    onCancelReply?: () => void;

    onPickFiles?: () => Promise<void> | void;
    onInsertLink?: () => Promise<void> | void;
    onPickLocation?: () => Promise<void> | void;

    onStartVoiceRecord?: () => Promise<void> | void;
    onStopVoiceRecord?: () => Promise<VoiceDraft | null> | VoiceDraft | null | void;
    onSendVoice?: (voice: VoiceDraft) => Promise<boolean> | boolean | void;
    onPlayVoicePreview?: (voice: VoiceDraft) => Promise<void> | void;
    onStopVoicePreview?: () => Promise<void> | void;

    recordingMeter?: number;
    recordingDurationMs?: number;
};

const MIN_H = 40;
const MAX_H = 120;
const WAVE_SLOTS = 22;
const MAX_MESSAGE_LENGTH = 2000;

const ACCENT = "#8D4DF3";
const ACCENT_DEEP = "#0120D4";
const ACCENT_SOFT = "#EEF2FF";
const ACCENT_SOFT_2 = "#F5F3FF";
const TEXT = "#111827";
const TEXT_SUB = "rgba(17,24,39,0.65)";
const BORDER = "rgba(15,23,42,0.06)";

type ContentSizeChangeEvent = NativeSyntheticEvent<{
    contentSize: { width: number; height: number };
}>;

function isDeletedMessage(m?: ChatMessageUi | null) {
    return Boolean(
        (m as any)?.isDeleted ||
        (m as any)?.isDelete ||
        (m as any)?.deleted ||
        (m as any)?.status === "DELETED"
    );
}

function replyPreview(m: ChatMessageUi) {
    if (isDeletedMessage(m)) return "Tin nhắn đã bị xóa";

    switch (m.type) {
        case "text":
            return (m.text || "").trim() || "—";
        case "media":
            return (m.text || "").trim() || "[Ảnh]";
        case "file":
            return (m.text || "").trim() || "[Tệp]";
        case "link": {
            const text = (m.text || "").trim();
            if (text) return text;
            const url = m.link?.url || "";
            if (url) return url;
            const title = m.link?.title || "";
            if (title) return title;
            return "[Liên kết]";
        }
        case "location":
            return (m.text || "").trim() || "[Vị trí]";
        case "voice":
            return "[Ghi âm]";
        default:
            return "—";
    }
}

function formatDuration(ms: number) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mm = Math.floor(totalSec / 60)
        .toString()
        .padStart(2, "0");
    const ss = Math.floor(totalSec % 60)
        .toString()
        .padStart(2, "0");
    return `${mm}:${ss}`;
}

async function requestCameraPermission() {
    if (Platform.OS !== "android") return true;

    const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
            title: "Cấp quyền camera",
            message: "Ứng dụng cần quyền camera để chụp ảnh gửi trong chat.",
            buttonPositive: "Đồng ý",
            buttonNegative: "Huỷ",
            buttonNeutral: "Để sau",
        }
    );

    return granted === PermissionsAndroid.RESULTS.GRANTED;
}

function createInitialWave() {
    return Array.from({ length: WAVE_SLOTS }, (_, i) => 0.16 + ((i % 4) * 0.04));
}

function clampMeter(level?: number) {
    const n = Number(level);
    if (!Number.isFinite(n)) return 0.12;
    return Math.max(0.05, Math.min(1, n));
}

function normalizeUrl(url: string) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

function extractFirstUrl(text: string) {
    const match = String(text || "").match(
        /((https?:\/\/)?((www\.)?)[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([^\s]*)?)/i
    );
    return match?.[0] ? normalizeUrl(match[0]) : null;
}

function getHostname(url?: string | null) {
    const raw = String(url ?? "").trim();
    if (!raw) return "";

    const normalized = normalizeUrl(raw);
    const match = normalized.match(/^https?:\/\/([^\/?#]+)/i);
    if (!match?.[1]) return "";

    return match[1].replace(/^www\./i, "");
}

function getQueryParamByRegex(url: string, key: string) {
    const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`[?&]${safeKey}=([^&#]+)`, "i");
    const match = url.match(regex);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function getVideoYoutubeId(url: string) {
    const safe = normalizeUrl(url);

    const patterns = [
        /(?:youtube\.com\/watch\?v=)([\w-]+)/i,
        /(?:youtu\.be\/)([\w-]+)/i,
        /(?:youtube\.com\/shorts\/)([\w-]+)/i,
        /(?:youtube\.com\/embed\/)([\w-]+)/i,
    ];

    for (const p of patterns) {
        const match = safe.match(p);
        if (match?.[1]) return match[1];
    }

    const v = getQueryParamByRegex(safe, "v");
    if (v) return v;

    return null;
}

function getThumbnailYoutube(id: string) {
    return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

function buildLinkPayloadFromText(text: string): LinkDraftPayload | null {
    const url = extractFirstUrl(text);
    if (!url) return null;

    const youtubeId = getVideoYoutubeId(url);
    const isYoutube = !!youtubeId;

    return {
        url,
        text: String(text || "").trim(),
        domain: getHostname(url),
        thumbnail: isYoutube ? getThumbnailYoutube(youtubeId as string) : null,
        youtubeId,
        sourceType: isYoutube ? "youtube" : "url",
    };
}

function VoiceWave({
    levels,
    active,
}: {
    levels: number[];
    active: boolean;
}) {
    return (
        <View style={styles.waveWrap}>
            {levels.map((value, index) => {
                const h = 6 + Math.round(clampMeter(value) * 22);
                return (
                    <View
                        key={`${index}`}
                        style={[
                            styles.waveBar,
                            {
                                height: h,
                                opacity: active ? 1 : 0.72,
                            },
                        ]}
                    />
                );
            })}
        </View>
    );
}

export function MessageInputBar({
    text,
    setText,
    onSend,
    onSendImages,
    onSendLink,
    allowChat,
    replyTo,
    onCancelReply,
    onPickFiles,
    onInsertLink,
    onPickLocation,
    onStartVoiceRecord,
    onStopVoiceRecord,
    onSendVoice,
    onPlayVoicePreview,
    onStopVoicePreview,
    recordingMeter,
    recordingDurationMs,
}: Props) {
    const [inputH, setInputH] = React.useState(MIN_H);
    const [selectedImages, setSelectedImages] = React.useState<PickerAsset[]>([]);
    const [isBusy, setIsBusy] = React.useState(false);
    const [actionsExpanded, setActionsExpanded] = React.useState(false);

    const [isRecording, setIsRecording] = React.useState(false);
    const [recordingMsLocal, setRecordingMsLocal] = React.useState(0);
    const [voiceDraft, setVoiceDraft] = React.useState<VoiceDraft | null>(null);
    const [isPlayingPreview, setIsPlayingPreview] = React.useState(false);
    const [waveLevels, setWaveLevels] = React.useState<number[]>(createInitialWave());
    const [showLengthWarning, setShowLengthWarning] = React.useState(false);

    const previewEndTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const stopPreviewRef = React.useRef<Props["onStopVoicePreview"]>(onStopVoicePreview);
    const lastMeterRef = React.useRef<number>(0);

    const actionsAnim = React.useRef(new Animated.Value(0)).current;
    const linkPreviewAnim = React.useRef(new Animated.Value(0)).current;
    const micPulseAnim = React.useRef(new Animated.Value(0)).current;

    const trimmed = text.trim();
    const hasText = trimmed.length > 0;
    const hasSelectedImages = selectedImages.length > 0;
    const isOverLimit = text.length > MAX_MESSAGE_LENGTH;
    const detectedLinkPayload = React.useMemo(
        () => buildLinkPayloadFromText(trimmed),
        [trimmed]
    );

    const canSubmit = (hasText || hasSelectedImages) && !isOverLimit;
    const isVoiceMode = isRecording || !!voiceDraft;
    const canInteract = allowChat && !isBusy;
    const canType = canInteract && !isVoiceMode;
    const canOpenActions = canInteract && !isVoiceMode;
    const hasExternalDuration =
        typeof recordingDurationMs === "number" && recordingDurationMs >= 0;

    const displayedRecordingMs = isRecording
        ? hasExternalDuration
            ? Number(recordingDurationMs)
            : recordingMsLocal
        : (voiceDraft?.durationMs ?? 0);

    const clearPreviewEndTimer = React.useCallback(() => {
        if (previewEndTimerRef.current) {
            clearTimeout(previewEndTimerRef.current);
            previewEndTimerRef.current = null;
        }
    }, []);

    const resetWave = React.useCallback(() => {
        lastMeterRef.current = 0;
        setWaveLevels(createInitialWave());
    }, []);

    const pushWaveLevel = React.useCallback((level: number) => {
        const normalized = clampMeter(level);

        if (Math.abs(lastMeterRef.current - normalized) < 0.015) return;
        lastMeterRef.current = normalized;

        setWaveLevels((prev) => {
            const next = prev.length >= WAVE_SLOTS ? prev.slice(1) : [...prev];
            next.push(normalized);
            return next;
        });
    }, []);

    React.useEffect(() => {
        stopPreviewRef.current = onStopVoicePreview;
    }, [onStopVoicePreview]);

    React.useEffect(() => {
        Animated.timing(actionsAnim, {
            toValue: actionsExpanded && !isVoiceMode ? 1 : 0,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [actionsAnim, actionsExpanded, isVoiceMode]);

    React.useEffect(() => {
        const shouldShow = !!detectedLinkPayload && !hasSelectedImages && !isVoiceMode;
        Animated.timing(linkPreviewAnim, {
            toValue: shouldShow ? 1 : 0,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [detectedLinkPayload, hasSelectedImages, isVoiceMode, linkPreviewAnim]);

    React.useEffect(() => {
        let animation: Animated.CompositeAnimation | null = null;

        if (isRecording) {
            micPulseAnim.setValue(0);
            animation = Animated.loop(
                Animated.sequence([
                    Animated.timing(micPulseAnim, {
                        toValue: 1,
                        duration: 700,
                        easing: Easing.out(Easing.quad),
                        useNativeDriver: true,
                    }),
                    Animated.timing(micPulseAnim, {
                        toValue: 0,
                        duration: 700,
                        easing: Easing.in(Easing.quad),
                        useNativeDriver: true,
                    }),
                ])
            );
            animation.start();
        } else {
            micPulseAnim.stopAnimation();
            micPulseAnim.setValue(0);
        }

        return () => {
            animation?.stop();
        };
    }, [isRecording, micPulseAnim]);

    React.useEffect(() => {
        if (!isRecording || hasExternalDuration) return;

        const timer = setInterval(() => {
            setRecordingMsLocal((prev) => prev + 200);
        }, 200);

        return () => clearInterval(timer);
    }, [isRecording, hasExternalDuration]);

    React.useEffect(() => {
        if (!isRecording) return;

        if (typeof recordingMeter === "number" && Number.isFinite(recordingMeter)) {
            pushWaveLevel(recordingMeter);
            return;
        }

        const id = setInterval(() => {
            pushWaveLevel(0.2 + Math.random() * 0.55);
        }, 160);

        return () => clearInterval(id);
    }, [isRecording, recordingMeter, pushWaveLevel]);

    React.useEffect(() => {
        return () => {
            clearPreviewEndTimer();
            Promise.resolve(stopPreviewRef.current?.()).catch(() => undefined);
        };
    }, [clearPreviewEndTimer]);

    React.useEffect(() => {
        setShowLengthWarning(text.length > MAX_MESSAGE_LENGTH);
    }, [text]);

    const onContentSizeChange = React.useCallback((e: ContentSizeChangeEvent) => {
        const h = e.nativeEvent.contentSize?.height ?? MIN_H;
        const next = Math.max(MIN_H, Math.min(MAX_H, Math.ceil(h)));

        if (Math.abs(next - inputH) > 2) {
            setInputH(next);
        }
    }, [inputH]);

    const removeSelectedImage = React.useCallback((index: number) => {
        setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const appendPickedAssets = React.useCallback((assets: PickerAsset[]) => {
        if (!assets.length) return;

        setSelectedImages((prev) => {
            const existing = new Set(prev.map((x) => `${x.uri}|${x.fileName}|${x.type}`));
            const next = [...prev];

            for (const a of assets) {
                const key = `${a.uri}|${a.fileName}|${a.type}`;
                if (!existing.has(key)) {
                    existing.add(key);
                    next.push(a);
                }
            }

            return next;
        });
    }, []);

    const stopPreviewIfNeeded = React.useCallback(async () => {
        clearPreviewEndTimer();

        if (!isPlayingPreview) return;

        try {
            await Promise.resolve(onStopVoicePreview?.());
        } finally {
            setIsPlayingPreview(false);
        }
    }, [clearPreviewEndTimer, isPlayingPreview, onStopVoicePreview]);

    const discardVoiceDraft = React.useCallback(async () => {
        await stopPreviewIfNeeded();
        setVoiceDraft(null);
        setRecordingMsLocal(0);
        resetWave();
    }, [resetWave, stopPreviewIfNeeded]);

    const handleSubmit = React.useCallback(async () => {
        if (!allowChat || !canSubmit || isBusy || isVoiceMode) return;

        if (isOverLimit) {
            Alert.alert("Tin nhắn quá dài", `Vui lòng nhập tin nhắn ngắn hơn ${MAX_MESSAGE_LENGTH} ký tự.`);
            return;
        }

        setIsBusy(true);

        try {
            let ok = false;

            if (hasSelectedImages) {
                const ret = onSendImages?.(selectedImages, trimmed);
                const resolved = await Promise.resolve(ret as any);
                ok = typeof resolved === "boolean" ? resolved : true;
            } else if (detectedLinkPayload && onSendLink) {
                const ret = onSendLink(detectedLinkPayload);
                const resolved = await Promise.resolve(ret as any);
                ok = typeof resolved === "boolean" ? resolved : true;
            } else {
                const ret = onSend?.();
                const resolved = await Promise.resolve(ret as any);
                ok = typeof resolved === "boolean" ? resolved : true;
            }

            if (ok) {
                setText("");
                setSelectedImages([]);
                setInputH(MIN_H);
                setActionsExpanded(false);
            } else {
                Alert.alert("Không thể gửi", "Gửi tin nhắn thất bại.");
            }
        } catch (e: any) {
            Alert.alert("Không thể gửi", e?.message || "Đã xảy ra lỗi.");
        } finally {
            setIsBusy(false);
        }
    }, [
        allowChat,
        canSubmit,
        detectedLinkPayload,
        hasSelectedImages,
        isBusy,
        isOverLimit,
        isVoiceMode,
        onSend,
        onSendImages,
        onSendLink,
        selectedImages,
        setText,
        trimmed,
    ]);

    const handleStartRecording = React.useCallback(async () => {
        if (!canInteract || hasText || hasSelectedImages || isVoiceMode) return;

        if (!onStartVoiceRecord || !onStopVoiceRecord || !onSendVoice) {
            Alert.alert("Thông báo", "Bạn chưa nối đầy đủ chức năng ghi âm.");
            return;
        }

        try {
            await stopPreviewIfNeeded();
            setActionsExpanded(false);
            setVoiceDraft(null);
            setRecordingMsLocal(0);
            resetWave();

            await Promise.resolve(onStartVoiceRecord());
            setIsRecording(true);
        } catch (e: any) {
            Alert.alert("Không thể ghi âm", e?.message || "Đã xảy ra lỗi.");
        }
    }, [
        canInteract,
        hasSelectedImages,
        hasText,
        isVoiceMode,
        onSendVoice,
        onStartVoiceRecord,
        onStopVoiceRecord,
        resetWave,
        stopPreviewIfNeeded,
    ]);

    const handleStopRecording = React.useCallback(async () => {
        if (!isRecording || !onStopVoiceRecord) return;

        try {
            const effectiveMs = displayedRecordingMs;
            const draft = await Promise.resolve(onStopVoiceRecord());

            setIsRecording(false);

            if (!draft?.uri) {
                Alert.alert("Thông báo", "Không lấy được file ghi âm.");
                setRecordingMsLocal(0);
                resetWave();
                return;
            }

            const normalizedDraft: VoiceDraft = {
                ...draft,
                durationMs: draft.durationMs > 0 ? draft.durationMs : effectiveMs,
            };

            setVoiceDraft(normalizedDraft);
            setRecordingMsLocal(normalizedDraft.durationMs);
        } catch (e: any) {
            setIsRecording(false);
            Alert.alert("Không thể dừng ghi âm", e?.message || "Đã xảy ra lỗi.");
        }
    }, [displayedRecordingMs, isRecording, onStopVoiceRecord, resetWave]);

    const handleSendVoiceDraft = React.useCallback(async () => {
        if (!voiceDraft || !onSendVoice || isBusy) return;

        setIsBusy(true);

        try {
            await stopPreviewIfNeeded();

            const ret = onSendVoice(voiceDraft);
            const resolved = await Promise.resolve(ret as any);
            const ok = typeof resolved === "boolean" ? resolved : true;

            if (!ok) {
                Alert.alert("Không thể gửi", "Gửi voice thất bại.");
                return;
            }

            setVoiceDraft(null);
            setRecordingMsLocal(0);
            resetWave();
            setActionsExpanded(false);
        } catch (e: any) {
            Alert.alert("Không thể gửi", e?.message || "Đã xảy ra lỗi.");
        } finally {
            setIsBusy(false);
        }
    }, [isBusy, onSendVoice, resetWave, stopPreviewIfNeeded, voiceDraft]);

    const togglePreviewVoice = React.useCallback(async () => {
        if (!voiceDraft) return;

        try {
            if (isPlayingPreview) {
                clearPreviewEndTimer();
                await Promise.resolve(onStopVoicePreview?.());
                setIsPlayingPreview(false);
                return;
            }

            await Promise.resolve(onPlayVoicePreview?.(voiceDraft));
            setIsPlayingPreview(true);

            clearPreviewEndTimer();
            previewEndTimerRef.current = setTimeout(() => {
                setIsPlayingPreview(false);
                previewEndTimerRef.current = null;
            }, Math.max(800, voiceDraft.durationMs + 180));
        } catch (e: any) {
            clearPreviewEndTimer();
            Alert.alert("Không thể phát", e?.message || "Đã xảy ra lỗi.");
            setIsPlayingPreview(false);
        }
    }, [
        clearPreviewEndTimer,
        isPlayingPreview,
        onPlayVoicePreview,
        onStopVoicePreview,
        voiceDraft,
    ]);

    const handlePickImages = React.useCallback(async () => {
        if (!canOpenActions) return;

        try {
            const res = await launchImageLibrary({
                mediaType: "photo",
                selectionLimit: Platform.OS === "android" ? 0 : 10,
                includeBase64: false,
                assetRepresentationMode: "current",
                presentationStyle: "fullScreen",
            });

            if (res.didCancel) return;

            if (res.errorCode) {
                Alert.alert("Không thể chọn ảnh", res.errorMessage || "Đã xảy ra lỗi.");
                return;
            }

            const assets: PickerAsset[] = (res.assets ?? [])
                .filter((a) => !!a.uri)
                .map((a) => ({
                    uri: a.uri as string,
                    fileName: a.fileName,
                    type: a.type,
                }));

            if (!assets.length) {
                Alert.alert("Thông báo", "Không lấy được ảnh đã chọn.");
                return;
            }

            appendPickedAssets(assets);
            setActionsExpanded(false);
        } catch (e: any) {
            Alert.alert("Không thể chọn ảnh", e?.message || "Đã xảy ra lỗi.");
        }
    }, [canOpenActions, appendPickedAssets]);

    const handleOpenCamera = React.useCallback(async () => {
        if (!canOpenActions) return;

        try {
            const granted = await requestCameraPermission();
            if (!granted) {
                Alert.alert("Chưa cấp quyền", "Bạn cần cấp quyền camera để chụp ảnh.");
                return;
            }

            const res = await launchCamera({
                mediaType: "photo",
                saveToPhotos: true,
                includeBase64: false,
                cameraType: "back",
                quality: 0.8,
                maxWidth: 1920,
                maxHeight: 1920,
            });

            if (res.didCancel) return;

            if (res.errorCode) {
                Alert.alert("Không thể mở camera", res.errorMessage || "Đã xảy ra lỗi.");
                return;
            }

            const asset = res.assets?.[0];
            if (!asset?.uri) return;

            const assets: PickerAsset[] = [{
                uri: asset.uri,
                fileName: asset.fileName,
                type: asset.type,
            }];

            appendPickedAssets(assets);
            setActionsExpanded(false);
        } catch (e: any) {
            Alert.alert("Không thể chụp ảnh", e?.message || "Đã xảy ra lỗi.");
        }
    }, [canOpenActions, appendPickedAssets]);

    const runOptionalAction = React.useCallback(
        async (cb?: () => Promise<void> | void, fallbackText?: string) => {
            if (!canOpenActions) return;

            try {
                if (!cb) {
                    Alert.alert("Thông báo", fallbackText || "Chức năng này chưa được kết nối.");
                    return;
                }

                await Promise.resolve(cb());
                setActionsExpanded(false);
            } catch (e: any) {
                Alert.alert("Không thể thực hiện", e?.message || "Đã xảy ra lỗi.");
            }
        },
        [canOpenActions]
    );

    const plusRotate = actionsAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "45deg"],
    });

    const trayTranslateY = actionsAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [-10, 0],
    });

    const linkTranslateY = linkPreviewAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [-8, 0],
    });

    const micPulseScale = micPulseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.45],
    });

    const micPulseOpacity = micPulseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.22, 0],
    });

    const plusStyle = React.useCallback(
        ({ pressed }: { pressed: boolean }) => [
            styles.plusBtn,
            pressed && styles.pressed,
            !canOpenActions && styles.disabled,
        ],
        [canOpenActions]
    );

    const voiceStyle = React.useCallback(
        ({ pressed }: { pressed: boolean }) => [
            styles.voiceBtn,
            pressed && styles.sendPressed,
            !canInteract && styles.disabled,
        ],
        [canInteract]
    );

    const sendStyle = React.useCallback(
        ({ pressed }: { pressed: boolean }) => [
            styles.sendBtn,
            pressed && styles.sendPressed,
            !canInteract && styles.disabled,
        ],
        [canInteract]
    );

    const actionItems = React.useMemo(() => {
        const items: Array<{
            key: string;
            label: string;
            icon: string;
            onPress: () => void;
        }> = [
                {
                    key: "image",
                    label: "Ảnh",
                    icon: "image-outline",
                    onPress: handlePickImages,
                },
                {
                    key: "camera",
                    label: "Camera",
                    icon: "camera-outline",
                    onPress: handleOpenCamera,
                },
                {
                    key: "link",
                    label: "Link",
                    icon: "link-outline",
                    onPress: () =>
                        runOptionalAction(onInsertLink, "Bạn chưa nối chức năng gửi link."),
                },
            ];

        // if (onPickFiles) {
        //     items.push({
        //         key: "file",
        //         label: "File",
        //         icon: "document-outline",
        //         onPress: () =>
        //             runOptionalAction(onPickFiles, "Bạn chưa nối chức năng gửi file."),
        //     });
        // }

        // if (onPickLocation) {
        //     items.push({
        //         key: "location",
        //         label: "Vị trí",
        //         icon: "location-outline",
        //         onPress: () =>
        //             runOptionalAction(onPickLocation, "Bạn chưa nối chức năng gửi vị trí."),
        //     });
        // }

        return items;
    }, [
        handleOpenCamera,
        handlePickImages,
        onInsertLink,
        onPickFiles,
        onPickLocation,
        runOptionalAction,
    ]);

    const renderComposer = () => {
        if (isVoiceMode) {
            return (
                <View style={styles.voiceComposer}>
                    <View style={styles.voiceLeadWrap}>
                        {isRecording && (
                            <Animated.View
                                pointerEvents="none"
                                style={[
                                    styles.voicePulseRing,
                                    {
                                        opacity: micPulseOpacity,
                                        transform: [{ scale: micPulseScale }],
                                    },
                                ]}
                            />
                        )}

                        <Pressable
                            disabled={isRecording || !voiceDraft}
                            onPress={togglePreviewVoice}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel={
                                isRecording
                                    ? "Đang ghi âm"
                                    : isPlayingPreview
                                        ? "Tạm dừng nghe lại"
                                        : "Phát nghe lại"
                            }
                            style={({ pressed }) => [
                                styles.voiceLead,
                                pressed && !isRecording && !!voiceDraft && styles.pressed,
                                (isRecording || !voiceDraft) && styles.voiceLeadDisabled,
                            ]}
                        >
                            <Ionicons
                                name={isRecording ? "mic" : isPlayingPreview ? "pause" : "play"}
                                size={18}
                                color={ACCENT}
                            />
                        </Pressable>
                    </View>

                    <View style={styles.voiceCenter}>
                        <View style={styles.voiceTopRow}>
                            <Text style={styles.voiceStateText} numberOfLines={1}>
                                {isRecording
                                    ? "Đang ghi âm..."
                                    : isPlayingPreview
                                        ? "Đang phát"
                                        : "Nghe lại"}
                            </Text>

                            <Text style={styles.voiceTime}>
                                {formatDuration(displayedRecordingMs)}
                            </Text>
                        </View>

                        <View style={styles.voiceWaveTouch}>
                            <VoiceWave
                                levels={waveLevels}
                                active={isRecording || isPlayingPreview}
                            />
                        </View>
                    </View>



                    {!isRecording && !!voiceDraft && (
                        <Pressable
                            onPress={discardVoiceDraft}
                            hitSlop={10}
                            style={({ pressed }) => [
                                styles.voiceDiscardBtn,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Ionicons name="trash-outline" size={18} color="#EF4444" />
                        </Pressable>
                    )}
                </View>
            );
        }

        return (
            <View
                style={[
                    styles.bubble,
                    !allowChat && styles.disabledBubble,
                    {
                        minHeight: MIN_H,
                        maxHeight: MAX_H,
                    },
                ]}
            >
                <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder={hasSelectedImages ? "Thêm chú thích..." : "Aa"}
                    placeholderTextColor="#8A8D91"
                    editable={canType}
                    multiline
                    scrollEnabled={inputH >= MAX_H}
                    maxLength={MAX_MESSAGE_LENGTH + 100}
                    onContentSizeChange={onContentSizeChange}
                    textAlignVertical="top"
                    style={[
                        styles.input,
                        {
                            height: inputH,
                        },
                    ]}
                    selectionColor={ACCENT}
                />
                {showLengthWarning && (
                    <Text style={styles.lengthWarning}>
                        Tin nhắn quá dài ({text.length}/{MAX_MESSAGE_LENGTH})
                    </Text>
                )}
            </View>
        );
    };

    const renderRightAction = () => {
        if (isRecording) {
            return (
                <Pressable
                    onPress={handleStopRecording}
                    style={sendStyle}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Dừng ghi âm"
                    disabled={!canInteract}
                >
                    <Ionicons name="stop" size={20} color="#EF4444" />
                </Pressable>
            );
        }

        if (voiceDraft) {
            return (
                <Pressable
                    onPress={handleSendVoiceDraft}
                    style={sendStyle}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Gửi voice"
                    disabled={!canInteract}
                >
                    {isBusy ? (
                        <ActivityIndicator size="small" color={ACCENT} />
                    ) : (
                        <Ionicons name="send" size={22} color={ACCENT} />
                    )}
                </Pressable>
            );
        }

        if (canSubmit) {
            return (
                <Pressable
                    onPress={handleSubmit}
                    style={sendStyle}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Gửi"
                    disabled={!canInteract}
                >
                    {isBusy ? (
                        <ActivityIndicator size="small" color={ACCENT} />
                    ) : (
                        <Ionicons name="send" size={22} color={ACCENT} />
                    )}
                </Pressable>
            );
        }

        return (
            <Pressable
                onPress={handleStartRecording}
                style={voiceStyle}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Ghi âm"
                disabled={!canInteract}
            >
                <Ionicons name="mic" size={22} color={ACCENT} />
            </Pressable>
        );
    };

    const showLinkPreview = !!detectedLinkPayload && !hasSelectedImages && !isVoiceMode;

    return (
        <View style={styles.wrap}>
            {!!replyTo && (
                <View style={styles.replyBar}>
                    <View style={styles.replyLeft}>
                        <View style={styles.replyLine} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.replyTitle} numberOfLines={1}>
                                Trả lời {replyTo.sender?.fullName ?? "Người dùng"}
                            </Text>
                            <Text style={styles.replyText} numberOfLines={1}>
                                {replyPreview(replyTo)}
                            </Text>
                        </View>
                    </View>

                    <Pressable
                        onPress={onCancelReply}
                        hitSlop={10}
                        style={({ pressed }) => [styles.replyClose, pressed && { opacity: 0.7 }]}
                        accessibilityRole="button"
                        accessibilityLabel="Huỷ trả lời"
                    >
                        <Ionicons name="close" size={18} color="rgba(17,24,39,0.78)" />
                    </Pressable>
                </View>
            )}

            {actionsExpanded && !isVoiceMode && (
                <Animated.View
                    style={[
                        styles.actionTray,
                        {
                            opacity: actionsAnim,
                            transform: [{ translateY: trayTranslateY }],
                        },
                    ]}
                >
                    {actionItems.map((item) => (
                        <Pressable
                            key={item.key}
                            onPress={item.onPress}
                            disabled={!canOpenActions}
                            style={({ pressed }) => [
                                styles.actionChip,
                                pressed && styles.actionChipPressed,
                                !canOpenActions && styles.disabled,
                            ]}
                        >
                            <View style={styles.actionIconWrap}>
                                <Ionicons name={item.icon} size={18} color={TEXT} />
                            </View>
                            <Text style={styles.actionLabel}>{item.label}</Text>
                        </Pressable>
                    ))}
                </Animated.View>
            )}

            {showLinkPreview && (
                <Animated.View
                    style={[
                        styles.linkPreviewWrap,
                        {
                            opacity: linkPreviewAnim,
                            transform: [{ translateY: linkTranslateY }],
                        },
                    ]}
                >
                    {!!detectedLinkPayload.thumbnail && (
                        <Image
                            source={{ uri: detectedLinkPayload.thumbnail }}
                            style={styles.linkThumb}
                        />
                    )}

                    <View style={styles.linkBody}>
                        <View style={styles.linkTopRow}>
                            <Ionicons
                                name={
                                    detectedLinkPayload.sourceType === "youtube"
                                        ? "logo-youtube"
                                        : "link-outline"
                                }
                                size={16}
                                color={ACCENT}
                            />
                            <Text style={styles.linkDomain} numberOfLines={1}>
                                {detectedLinkPayload.domain || "Liên kết"}
                            </Text>
                        </View>

                        <Text style={styles.linkUrl} numberOfLines={2}>
                            {detectedLinkPayload.url}
                        </Text>

                        {detectedLinkPayload.sourceType === "youtube" && (
                            <Text style={styles.linkHint} numberOfLines={1}>
                                Sẽ gửi kèm thumbnail YouTube vào socket
                            </Text>
                        )}
                    </View>
                </Animated.View>
            )}

            {hasSelectedImages && !isVoiceMode && (
                <View style={styles.previewWrap}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {selectedImages.map((img, index) => (
                            <View key={`${img.uri}-${index}`} style={styles.previewItem}>
                                <Image source={{ uri: img.uri }} style={styles.previewImage} />
                                <Pressable
                                    onPress={() => removeSelectedImage(index)}
                                    style={styles.previewRemove}
                                    hitSlop={8}
                                    disabled={isBusy}
                                >
                                    <Ionicons name="close" size={14} color="#fff" />
                                </Pressable>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}

            <View style={styles.row}>
                <Pressable
                    disabled={!canOpenActions}
                    onPress={() => setActionsExpanded((v) => !v)}
                    style={plusStyle}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Mở menu gửi nội dung"
                >
                    <Animated.View style={{ transform: [{ rotate: plusRotate }] }}>
                        <Ionicons name="add-circle" size={34} color={ACCENT} />
                    </Animated.View>
                </Pressable>

                {renderComposer()}
                {renderRightAction()}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        paddingHorizontal: 10,
        paddingTop: 8,
        paddingBottom: 10,
        backgroundColor: "#FFFFFF",
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: "rgba(0,0,0,0.08)",
    },

    replyBar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
        marginBottom: 8,
        borderRadius: 14,
        backgroundColor: "#E8E8E8",
        borderWidth: 1,
        borderColor: "#FF0000",
    },

    replyLeft: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },

    replyLine: {
        width: 3,
        height: 34,
        borderRadius: 2,
        backgroundColor: "#FF0000",
    },

    replyTitle: {
        fontSize: 12,
        fontWeight: "700",
        color: TEXT,
    },
    voiceLeadDisabled: {
        opacity: 0.9,
    },
    replyText: {
        marginTop: 2,
        fontSize: 12,
        color: TEXT_SUB,
    },

    replyClose: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0000FF",
    },

    actionTray: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
        marginBottom: 10,
        paddingHorizontal: 2,
    },

    actionChip: {
        width: "30.5%",
        minWidth: 92,
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 10,
        backgroundColor: "#F8FAFC",
        borderWidth: 1,
        borderColor: BORDER,
        alignItems: "center",
        justifyContent: "center",
    },

    actionChipPressed: {
        opacity: 0.72,
        transform: [{ scale: 0.98 }],
    },

    actionIconWrap: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 6,
    },

    actionLabel: {
        fontSize: 12,
        fontWeight: "700",
        color: TEXT,
    },

    linkPreviewWrap: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 8,
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: ACCENT_SOFT_2,
        borderWidth: 1,
        borderColor: "rgba(141,77,243,0.12)",
    },

    linkThumb: {
        width: 76,
        height: 76,
        backgroundColor: "#E5E7EB",
    },

    linkBody: {
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },

    linkTopRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginBottom: 4,
    },

    linkDomain: {
        flex: 1,
        fontSize: 12,
        fontWeight: "700",
        color: ACCENT_DEEP,
    },

    linkUrl: {
        fontSize: 12,
        lineHeight: 17,
        color: TEXT,
    },

    linkHint: {
        marginTop: 4,
        fontSize: 11,
        color: TEXT_SUB,
    },

    previewWrap: {
        marginBottom: 8,
        paddingLeft: 2,
    },

    previewItem: {
        width: 64,
        height: 64,
        borderRadius: 12,
        overflow: "hidden",
        marginRight: 8,
        position: "relative",
        backgroundColor: "#F3F4F6",
    },

    previewImage: {
        width: "100%",
        height: "100%",
    },

    previewRemove: {
        position: "absolute",
        top: 4,
        right: 4,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: "rgba(0,0,0,0.6)",
        alignItems: "center",
        justifyContent: "center",
    },

    row: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 8,
    },

    plusBtn: {
        width: 38,
        height: 38,
        alignItems: "center",
        justifyContent: "center",
    },

    bubble: {
        flex: 1,
        backgroundColor: "#F0F2F5",
        borderRadius: 24,
        paddingHorizontal: 14,
        paddingVertical: 8,
        justifyContent: "center",
    },

    disabledBubble: {
        opacity: 0.55,
    },

    input: {
        fontSize: 16,
        color: "#000",
        paddingTop: 0,
        paddingBottom: 0,
        textAlignVertical: "top",
    },

    lengthWarning: {
        position: "absolute",
        bottom: 4,
        right: 12,
        fontSize: 10,
        color: "#EF4444",
        fontWeight: "600",
    },

    voiceComposer: {
        flex: 1,
        minHeight: 48,
        borderRadius: 24,
        backgroundColor: "#F0F2F5",
        paddingHorizontal: 10,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        overflow: "hidden",
    },

    voiceLeadWrap: {
        width: 34,
        height: 34,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
    },

    voicePulseRing: {
        position: "absolute",
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: ACCENT,
    },

    voiceLead: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
    },

    voiceCenter: {
        flex: 1,
        minWidth: 0,
        overflow: "hidden",
    },

    voiceTopRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 6,
        gap: 8,
    },

    voiceStateText: {
        flex: 1,
        fontSize: 12,
        fontWeight: "700",
        color: TEXT,
    },

    voiceTime: {
        fontSize: 12,
        fontWeight: "700",
        color: TEXT_SUB,
        flexShrink: 0,
    },

    voiceWaveTouch: {
        borderRadius: 12,
        paddingVertical: 2,
        overflow: "hidden",
    },

    waveWrap: {
        height: 28,
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 2,
        overflow: "hidden",
        width: "100%",
    },

    waveBar: {
        flex: 1,
        maxWidth: 4,
        minWidth: 2,
        borderRadius: 999,
        backgroundColor: ACCENT,
    },

    voiceDiscardBtn: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
    },

    sendBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
    },

    voiceBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
    },

    pressed: {
        opacity: 0.65,
        transform: [{ scale: 0.96 }],
    },

    sendPressed: {
        opacity: 0.7,
        transform: [{ scale: 0.96 }],
    },

    disabled: {
        opacity: 0.4,
    },
});

export default MessageInputBar;