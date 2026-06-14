import * as React from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    Platform,
    Pressable,
    Animated,
    TouchableOpacity,
    StatusBar,
    Image,
    Modal,
    TextInput,
    Alert,
    PermissionsAndroid,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import LinearGradient from "react-native-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { MessageMeta } from "../components/MessageMeta";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import {
    pick,
    keepLocalCopy,
    isErrorWithCode,
    errorCodes,
} from "@react-native-documents/picker";
import Geolocation from "react-native-geolocation-service";
import Sound from "react-native-nitro-sound";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";

import { useChatRoomPage } from "../hooks/useChatRoomPage";
import type { RenderItem, ChatMessageUi, ChatRoomUi } from "../types/chatUi.types";
import {
    buildRenderDataNewestFirst,
    computeGroupMetaChron,
    findFirstUnreadIndexChron,
    isUnreadMessage,
} from "../utils/chatUtils";

import ChatBubble from "../components/ChatBubble";
import { TimeSeparator, UnreadSeparator } from "../components/ChatListSeparator";

import { setActiveRoomId, markRoomRead } from "../store/chatRoomSlice";
import { useAppDispatch } from "../../../store/hooks";

import MessageInputBar, {
    type LinkDraftPayload,
} from "../components/MessageInputBar";
import { getRoomAvatarUri } from "../utils/roomAvatar";
import { useChatSocket } from "../socket/ChatSocketProvider";
import { fetchFilePreviewUrl, mediaUrl } from "../../../shared/config/media";

type ChatPageInnerProps = {
    roomId: number;
    currentUserId: number;
    navigation?: any;
    route?: any;
    seedRoom?: ChatRoomUi | null;
};

type VoiceDraft = {
    uri: string;
    durationMs: number;
    fileName?: string;
    mimeType?: string;
};

function coerceSeedRoom(raw: any): ChatRoomUi | null {
    if (!raw || typeof raw !== "object") return null;
    const id = Number(raw?.id ?? 0);
    if (!id) return null;

    return {
        id,
        name: String(raw?.name ?? ""),
        type: String(raw?.type ?? ""),
        status: Number(raw?.status ?? 0),
        memberCount: Number(raw?.memberCount ?? 0),
        unreadCount: Number(raw?.unreadCount ?? 0),
        allowChat: Number(raw?.allowChat ?? 1),
        avatarSlug: raw?.avatarSlug ?? null,
        isMuted: !!raw?.isMuted,
        userAdminId: Number(raw?.userAdminId ?? raw?.userIdAdmin ?? 0) || null,
    };
}

function normalizeMeterLevel(raw: unknown): number {
    const value = Number(raw);

    if (!Number.isFinite(value)) {
        return 0.12;
    }

    if (value >= 0 && value <= 1) return value;

    if (value <= 0) {
        const normalized = (value + 60) / 60;
        return Math.max(0.05, Math.min(1, normalized));
    }

    return Math.max(0.05, Math.min(1, value / 100));
}

function normalizeUrl(url: string) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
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

function getHostname(url?: string | null) {
    const raw = String(url ?? "").trim();
    if (!raw) return "";

    const normalized = normalizeUrl(raw);
    const match = normalized.match(/^https?:\/\/([^\/?#]+)/i);
    if (!match?.[1]) return "";

    return match[1].replace(/^www\./i, "");
}

function buildSocketLinkPayload(input: {
    url: string;
    text?: string;
    title?: string;
    description?: string;
    thumbnail?: string | null;
    youtubeId?: string | null;
    sourceType?: "youtube" | "url";
}) {
    const url = normalizeUrl(input.url);
    const youtubeId = input.youtubeId ?? getVideoYoutubeId(url);
    const thumbnail =
        input.thumbnail !== undefined
            ? input.thumbnail
            : youtubeId
                ? getThumbnailYoutube(youtubeId)
                : null;

    return {
        url,
        text: String(input.text ?? url).trim() || url,
        title: String(input.title ?? "").trim(),
        description: String(input.description ?? "").trim(),
        domain: getHostname(url),
        thumbnail,
        youtubeId,
        sourceType: youtubeId ? "youtube" : (input.sourceType ?? "url"),
    };
}

function ChatPageInner({ roomId, currentUserId, navigation, seedRoom }: ChatPageInnerProps) {
    const insets = useSafeAreaInsets();
    const { subscribe } = useChatSocket();

    const safeUserId = currentUserId;
    const autoFetch = !!roomId && safeUserId > 0;

    const listRef = React.useRef<FlatList<RenderItem>>(null);
    const pendingScrollIndexRef = React.useRef<number | null>(null);
    const didInitScrollRef = React.useRef(false);

    const atBottomRef = React.useRef(true);

    const endReachedLockRef = React.useRef(false);
    const pendingScrollToBottomRef = React.useRef(false);
    const lastScrollAnchorRef = React.useRef<number>(0);

    const jumpTargetRef = React.useRef<number | null>(null);
    const jumpRunningRef = React.useRef(false);
    const jumpTryCountRef = React.useRef(0);
    const jumpLastLoadAtRef = React.useRef(0);

    const viewportHRef = React.useRef(0);
    const contentHRef = React.useRef(0);
    const autoFillLockRef = React.useRef(false);

    const emptyAnim = React.useRef(new Animated.Value(0)).current;

    const recordingUriRef = React.useRef<string | null>(null);
    const previewUriRef = React.useRef<string | null>(null);
    const lastRecordedUriRef = React.useRef<string | null>(null);
    const recordStartedAtRef = React.useRef<number>(0);

    const recorderActiveRef = React.useRef(false);
    const recordTransitionRef = React.useRef(false);

    const playerStoppingRef = React.useRef(false);
    const playerStartingRef = React.useRef(false);
    const playerActiveRef = React.useRef(false);
    const playbackSessionRef = React.useRef(0);

    const [text, setText] = React.useState("");
    const [inputH, setInputH] = React.useState(56);
    const [replyTo, setReplyTo] = React.useState<ChatMessageUi | null>(null);
    const [tsShown, setTsShown] = React.useState<Set<number>>(() => new Set());

    const [linkModalVisible, setLinkModalVisible] = React.useState(false);
    const [linkValue, setLinkValue] = React.useState("");

    const [voiceBusy, setVoiceBusy] = React.useState(false);
    const [isRecordingVoice, setIsRecordingVoice] = React.useState(false);
    const [recordDurationMs, setRecordDurationMs] = React.useState(0);
    const [recordingMeter, setRecordingMeter] = React.useState(0.12);
    const [playingVoiceMessageId, setPlayingVoiceMessageId] = React.useState<number | null>(null);
    const [playingVoiceProgressMs, setPlayingVoiceProgressMs] = React.useState(0);
    const [playingVoiceDurationMs, setPlayingVoiceDurationMs] = React.useState(0);

    const scrollToBottom = React.useCallback((animated = true) => {
        requestAnimationFrame(() => {
            listRef.current?.scrollToOffset({ offset: 0, animated });
        });
    }, []);

    const {
        room,
        messagesChron,
        loading,
        loadingMore,
        error,
        hasMore,
        loadMore,
        firstUnreadMessageId,
        unreadLabel,
        lastReadMessageId,
        nextCursor,
        sendText,
        sendDeleteMessage,
        sendMediaFromPicker,
        sendFilesFromPicker,
        sendLinkMessage,
        sendLocationMessage,
        sendVoiceFromFile,
        socketStatus,
        getSeenCountForMessage,
        sendRead,
    } = useChatRoomPage(roomId, safeUserId, 10, autoFetch, seedRoom);

    const dispatch = useAppDispatch();

    const allowChat =
        room?.allowChat === 1 ||
        (room?.allowChat === 0 && Number(currentUserId) === Number(room?.userAdminId));

    const headerAvatarUri = React.useMemo(
        () => getRoomAvatarUri(room as any, safeUserId),
        [room, safeUserId]
    );

    const openProfile = React.useCallback(() => {
        console.log("Open profile", room);
        navigation?.navigate?.("ChatUserProfile", {
            fullName: room?.name,
            subtitle: "",
            avatarUri: headerAvatarUri,
            type: room?.type,
            roomId: room?.id,
            userAdminId: room?.userAdminId ?? null,
            memberCount: room?.memberCount ?? 0,
            isMuted: room?.isMuted ?? false,
            allowChat: room?.allowChat ?? 1,
            userId: (room as any)?.userId ?? null,
        });
    }, [navigation, room, headerAvatarUri]);

    React.useEffect(() => {
        if (!roomId || !safeUserId || !subscribe) return;

        const unsub = subscribe((evt: any) => {
            if (!evt || typeof evt !== "object") return;

            const type = String(evt?.type ?? "").toLowerCase();
            if (type !== "leave_room") return;

            const payload = evt?.payload ?? {};
            const eventRoomId = Number(payload?.chatRoomId ?? 0);
            if (!eventRoomId || eventRoomId !== Number(roomId)) return;

            const ids = Array.isArray(payload?.userIds)
                ? payload.userIds.map((x: any) => Number(x)).filter(Boolean)
                : [];

            const meLeftRoom = ids.includes(Number(safeUserId));
            if (!meLeftRoom) return;

            navigation?.goBack?.();
        });

        return () => {
            try {
                if (typeof unsub === "function") unsub();
            } catch {
                //
            }
        };
    }, [subscribe, roomId, safeUserId, navigation]);

    React.useEffect(() => {
        didInitScrollRef.current = false;
        pendingScrollToBottomRef.current = false;
        lastScrollAnchorRef.current = 0;

        setReplyTo(null);

        jumpTargetRef.current = null;
        jumpRunningRef.current = false;
        jumpTryCountRef.current = 0;
        jumpLastLoadAtRef.current = 0;
        atBottomRef.current = true;
    }, [roomId]);

    const resetPlaybackUi = React.useCallback(() => {
        previewUriRef.current = null;
        setPlayingVoiceMessageId(null);
        setPlayingVoiceProgressMs(0);
        setPlayingVoiceDurationMs(0);
    }, []);

    const removePlaybackListenerSafe = React.useCallback(() => {
        try {
            Sound.removePlayBackListener();
        } catch {
            //
        }
    }, []);

    const safeStopPlayer = React.useCallback(
        async (options?: { resetUi?: boolean }) => {
            const shouldResetUi = options?.resetUi ?? true;

            if (playerStoppingRef.current) return;
            playerStoppingRef.current = true;

            try {
                removePlaybackListenerSafe();

                if (playerActiveRef.current || playerStartingRef.current) {
                    try {
                        await Sound.stopPlayer();
                    } catch {
                        //
                    }
                }
            } finally {
                playerActiveRef.current = false;
                playerStartingRef.current = false;

                if (shouldResetUi) {
                    resetPlaybackUi();
                } else {
                    previewUriRef.current = null;
                }

                playerStoppingRef.current = false;
            }
        },
        [removePlaybackListenerSafe, resetPlaybackUi]
    );

    React.useEffect(() => {
        return () => {
            try {
                Sound.removeRecordBackListener();
            } catch {
                //
            }

            playbackSessionRef.current += 1;
            void safeStopPlayer({ resetUi: false });

            if (recorderActiveRef.current) {
                void Sound.stopRecorder().catch(() => { });
            }

            previewUriRef.current = null;
        };
    }, [safeStopPlayer]);

    useFocusEffect(
        React.useCallback(() => {
            dispatch(setActiveRoomId(roomId));

            return () => {
                dispatch(setActiveRoomId(null));
            };
        }, [dispatch, roomId])
    );

    const groupMeta = React.useMemo(() => {
        return computeGroupMetaChron(messagesChron, safeUserId);
    }, [messagesChron, safeUserId]);

    const firstUnreadIndexChron = React.useMemo(() => {
        return findFirstUnreadIndexChron(
            messagesChron,
            safeUserId,
            firstUnreadMessageId,
            lastReadMessageId
        );
    }, [messagesChron, safeUserId, firstUnreadMessageId, lastReadMessageId]);

    const renderData: RenderItem[] = React.useMemo(() => {
        return buildRenderDataNewestFirst({
            messagesChron,
            firstUnreadIndexChron,
            unreadLabel,
        });
    }, [messagesChron, firstUnreadIndexChron, unreadLabel]);

    const hasMsgs = React.useMemo(() => {
        return messagesChron.length > 0;
    }, [messagesChron.length]);

    const lastMyMsgId = React.useMemo(() => {
        for (let i = messagesChron.length - 1; i >= 0; i--) {
            const m = messagesChron[i];
            if ((m.sender?.id ?? 0) === safeUserId) return m.id;
        }
        return 0;
    }, [messagesChron, safeUserId]);

    const firstUnreadMsgId = React.useMemo(() => {
        if (firstUnreadMessageId) return firstUnreadMessageId;
        if (!lastReadMessageId) return null;

        const m = messagesChron.find(
            (x) => x.id > lastReadMessageId && x.sender?.id !== safeUserId
        );
        return m?.id ?? null;
    }, [firstUnreadMessageId, lastReadMessageId, messagesChron, safeUserId]);

    const firstUnreadIndexInRender = React.useMemo(() => {
        if (!firstUnreadMsgId) return -1;
        return renderData.findIndex(
            (it) => it.kind === "msg" && it.msg.id === firstUnreadMsgId
        );
    }, [renderData, firstUnreadMsgId]);

    const lastMsgId = React.useMemo(() => {
        return messagesChron[messagesChron.length - 1]?.id ?? 0;
    }, [messagesChron]);

    const commitReadUpTo = React.useCallback(
        async (messageId: number) => {
            const targetId = Number(messageId ?? 0);
            if (!targetId || !roomId) return false;

            const ok = await sendRead(targetId);
            if (ok) {
                dispatch(markRoomRead({ roomId }));
            }
            return ok;
        },
        [dispatch, roomId, sendRead]
    );

    const toggleTimestamp = React.useCallback((id: number) => {
        setTsShown((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const requestLocationPermission = React.useCallback(async () => {
        if (Platform.OS !== "android") return true;

        const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
                title: "Cấp quyền vị trí",
                message: "Ứng dụng cần quyền vị trí để gửi vị trí hiện tại trong chat.",
                buttonPositive: "Đồng ý",
                buttonNegative: "Huỷ",
                buttonNeutral: "Để sau",
            }
        );

        return granted === PermissionsAndroid.RESULTS.GRANTED;
    }, []);

    const requestRecordAudioPermission = React.useCallback(async () => {
        if (Platform.OS !== "android") return true;

        const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            {
                title: "Cấp quyền micro",
                message: "Ứng dụng cần quyền micro để ghi âm gửi trong chat.",
                buttonPositive: "Đồng ý",
                buttonNegative: "Huỷ",
                buttonNeutral: "Để sau",
            }
        );

        return granted === PermissionsAndroid.RESULTS.GRANTED;
    }, []);

    const handleOpenLinkModal = React.useCallback(() => {
        setLinkValue("");
        setLinkModalVisible(true);
    }, []);

    const handlePlayVoiceMessage = React.useCallback(
        async (message: ChatMessageUi) => {
            const voice = (message as any)?.voice;

            const direct =
                typeof voice?.url === "string" && voice.url.trim().length > 0
                    ? voice.url.trim()
                    : typeof voice?.slug === "string" && voice.slug.trim().length > 0
                        ? mediaUrl(voice.slug)
                        : null;

            const fileId = Number(voice?.fileId ?? 0);

            const remoteUrl =
                direct ||
                (fileId ? await fetchFilePreviewUrl(fileId).catch(() => null) : null);

            if (!remoteUrl) {
                Alert.alert("Không thể phát", "Không tìm thấy file ghi âm.");
                return;
            }

            const sessionId = Date.now();
            playbackSessionRef.current = sessionId;

            try {
                await safeStopPlayer({ resetUi: true });

                playerStartingRef.current = true;

                setPlayingVoiceMessageId(message.id);
                setPlayingVoiceProgressMs(0);
                setPlayingVoiceDurationMs(
                    Math.max(0, Math.round(Number(voice?.duration ?? 0) * 1000))
                );

                await new Promise<void>((resolve) => setTimeout(resolve, 120));

                await Sound.startPlayer(remoteUrl);

                if (playbackSessionRef.current !== sessionId) {
                    await safeStopPlayer({ resetUi: true });
                    return;
                }

                previewUriRef.current = remoteUrl;
                playerActiveRef.current = true;
                playerStartingRef.current = false;

                removePlaybackListenerSafe();
                Sound.addPlayBackListener((e: any) => {
                    if (playbackSessionRef.current !== sessionId) return;

                    const current = Number(e?.currentPosition ?? 0);
                    const duration =
                        Number(e?.duration ?? 0) > 0
                            ? Number(e.duration)
                            : Math.max(0, Math.round(Number(voice?.duration ?? 0) * 1000));

                    setPlayingVoiceProgressMs(current);
                    setPlayingVoiceDurationMs(duration);

                    const finished =
                        !!e?.isFinished || (duration > 0 && current >= duration - 120);

                    if (finished) {
                        playbackSessionRef.current += 1;
                        void safeStopPlayer({ resetUi: true });
                    }
                });
            } catch (error: any) {
                playerStartingRef.current = false;
                playerActiveRef.current = false;
                await safeStopPlayer({ resetUi: true });

                Alert.alert("Không thể phát", error?.message || "Đã xảy ra lỗi.");
            }
        },
        [removePlaybackListenerSafe, safeStopPlayer]
    );

    const handleStopVoiceMessage = React.useCallback(
        async (_message?: ChatMessageUi) => {
            playbackSessionRef.current += 1;
            await safeStopPlayer({ resetUi: true });
        },
        [safeStopPlayer]
    );

    const handleSendDetectedLink = React.useCallback(
        async (payload: LinkDraftPayload) => {
            const replyId = replyTo?.id ?? 0;
            const socketPayload = buildSocketLinkPayload(payload);

            const ok = await sendLinkMessage(socketPayload as any, replyId);

            if (!ok) {
                Alert.alert("Không thể gửi", "Gửi liên kết thất bại.");
                return false;
            }

            setReplyTo(null);
            pendingScrollToBottomRef.current = true;
            atBottomRef.current = true;
            scrollToBottom(true);

            return true;
        },
        [replyTo, scrollToBottom, sendLinkMessage]
    );

    const handleSubmitLink = React.useCallback(async () => {
        const raw = String(linkValue ?? "").trim();
        if (!raw) {
            Alert.alert("Thiếu liên kết", "Vui lòng nhập link.");
            return;
        }

        const replyId = replyTo?.id ?? 0;
        const socketPayload = buildSocketLinkPayload({
            url: raw,
            text: raw,
        });

        const ok = await sendLinkMessage(socketPayload as any, replyId);

        if (!ok) {
            Alert.alert("Không thể gửi", "Gửi liên kết thất bại.");
            return;
        }

        setReplyTo(null);
        setLinkModalVisible(false);
        setLinkValue("");
        pendingScrollToBottomRef.current = true;
        atBottomRef.current = true;
        scrollToBottom(true);
    }, [linkValue, replyTo, sendLinkMessage, scrollToBottom]);

    const handlePickFiles = React.useCallback(async () => {
        try {
            const picked = await pick({
                allowMultiSelection: true,
                mode: "import",
            });

            if (!picked?.length) return;

            const filesToCopy = picked
                .filter((f) => !!f.uri)
                .map((f, index) => ({
                    uri: f.uri,
                    fileName: f.name ?? `file_${index + 1}`,
                    convertVirtualFileToType:
                        Array.isArray((f as any)?.convertibleToMimeTypes) &&
                            (f as any).convertibleToMimeTypes.length > 0
                            ? (f as any).convertibleToMimeTypes[0]?.mimeType ?? undefined
                            : undefined,
                }));

            const copied = await keepLocalCopy({
                destination: "documentDirectory",
                files: filesToCopy as any,
            });

            const assets = copied
                .map((copyResult: any, index: number) => {
                    if (copyResult?.status !== "success" || !copyResult?.localUri) return null;

                    const original = picked[index];
                    return {
                        uri: copyResult.localUri,
                        fileName: original?.name ?? `file_${index + 1}`,
                        type: original?.type ?? "application/octet-stream",
                    };
                })
                .filter(Boolean) as Array<{
                    uri: string;
                    fileName?: string;
                    type?: string;
                }>;

            if (!assets.length) {
                Alert.alert("Không thể chọn file", "Không có file hợp lệ để gửi.");
                return;
            }

            const replyId = replyTo?.id ?? 0;
            const ok = await sendFilesFromPicker(assets, "", replyId);

            if (!ok) {
                Alert.alert("Không thể gửi", "Gửi file thất bại.");
                return;
            }

            setReplyTo(null);
            pendingScrollToBottomRef.current = true;
            atBottomRef.current = true;
            scrollToBottom(true);
        } catch (error: unknown) {
            if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
                return;
            }

            Alert.alert(
                "Không thể chọn file",
                error instanceof Error ? error.message : "Đã xảy ra lỗi."
            );
        }
    }, [replyTo, sendFilesFromPicker, scrollToBottom]);

    const handlePickLocation = React.useCallback(async () => {
        try {
            const granted = await requestLocationPermission();
            if (!granted) {
                Alert.alert("Chưa cấp quyền", "Bạn cần cấp quyền vị trí để gửi location.");
                return;
            }

            const position = await new Promise<{
                latitude: number;
                longitude: number;
            }>((resolve, reject) => {
                Geolocation.getCurrentPosition(
                    (pos) => {
                        resolve({
                            latitude: pos.coords.latitude,
                            longitude: pos.coords.longitude,
                        });
                    },
                    (geoError) => {
                        reject(new Error(geoError.message || "Không lấy được vị trí"));
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 15000,
                        maximumAge: 10000,
                    }
                );
            });

            const replyId = replyTo?.id ?? 0;
            const label = `${position.latitude.toFixed(6)}, ${position.longitude.toFixed(6)}`;

            const ok = await sendLocationMessage(
                {
                    lat: position.latitude,
                    lng: position.longitude,
                    label,
                },
                replyId
            );

            if (!ok) {
                Alert.alert("Không thể gửi", "Gửi vị trí thất bại.");
                return;
            }

            setReplyTo(null);
            pendingScrollToBottomRef.current = true;
            atBottomRef.current = true;
            scrollToBottom(true);
        } catch (error: any) {
            Alert.alert("Không thể gửi vị trí", error?.message || "Đã xảy ra lỗi.");
        }
    }, [replyTo, requestLocationPermission, sendLocationMessage, scrollToBottom]);

    const handleStartVoiceRecord = React.useCallback(async () => {
        if (recordTransitionRef.current || voiceBusy || isRecordingVoice || recorderActiveRef.current) {
            return;
        }

        recordTransitionRef.current = true;
        setVoiceBusy(true);

        try {
            const granted = await requestRecordAudioPermission();
            if (!granted) {
                Alert.alert("Chưa cấp quyền", "Bạn cần cấp quyền micro để ghi âm.");
                return;
            }

            try {
                Sound.removeRecordBackListener();
            } catch {
                //
            }

            await safeStopPlayer({ resetUi: false });

            previewUriRef.current = null;
            recordingUriRef.current = null;
            lastRecordedUriRef.current = null;
            recorderActiveRef.current = false;

            setRecordDurationMs(0);
            setRecordingMeter(0.12);
            recordStartedAtRef.current = Date.now();

            try {
                await Sound.setSubscriptionDuration?.(0.1);
            } catch {
                //
            }

            const startedUri = await Sound.startRecorder(undefined, undefined, true);

            const normalizedStartedUri =
                typeof startedUri === "string" && startedUri.trim().length > 0
                    ? startedUri
                    : null;

            recordingUriRef.current = normalizedStartedUri;
            lastRecordedUriRef.current = normalizedStartedUri;
            recorderActiveRef.current = true;

            Sound.addRecordBackListener((e: any) => {
                const currentPosition = Number(e?.currentPosition ?? 0);

                setRecordDurationMs(
                    currentPosition > 0
                        ? currentPosition
                        : Math.max(0, Date.now() - recordStartedAtRef.current)
                );

                setRecordingMeter(normalizeMeterLevel(e?.currentMeter));
            });

            setIsRecordingVoice(true);
        } catch (error: any) {
            try {
                Sound.removeRecordBackListener();
            } catch {
                //
            }

            recorderActiveRef.current = false;
            setIsRecordingVoice(false);
            recordingUriRef.current = null;
            setRecordDurationMs(0);
            setRecordingMeter(0.12);

            Alert.alert("Không thể ghi âm", error?.message || "Đã xảy ra lỗi.");
        } finally {
            setVoiceBusy(false);
            recordTransitionRef.current = false;
        }
    }, [voiceBusy, isRecordingVoice, requestRecordAudioPermission, safeStopPlayer]);

    const handleStopVoiceRecord = React.useCallback(async (): Promise<VoiceDraft | null> => {
        if (
            recordTransitionRef.current ||
            voiceBusy ||
            !isRecordingVoice ||
            !recorderActiveRef.current
        ) {
            return null;
        }

        recordTransitionRef.current = true;
        setVoiceBusy(true);

        try {
            const stopResult = await Sound.stopRecorder();
            recorderActiveRef.current = false;

            try {
                Sound.removeRecordBackListener();
            } catch {
                //
            }

            setIsRecordingVoice(false);

            const stoppedUri =
                typeof stopResult === "string" && stopResult.includes("/")
                    ? stopResult
                    : null;

            const finalUri =
                stoppedUri ||
                recordingUriRef.current ||
                lastRecordedUriRef.current ||
                null;

            recordingUriRef.current = null;
            lastRecordedUriRef.current = finalUri;
            setRecordingMeter(0.12);

            if (!finalUri) {
                Alert.alert("Không thể ghi âm", "Không lấy được file ghi âm.");
                return null;
            }

            const fallbackDuration = Math.max(0, Date.now() - recordStartedAtRef.current);
            const durationMs = Math.max(1000, recordDurationMs || fallbackDuration);

            return {
                uri: finalUri,
                durationMs,
                fileName: "voice.m4a",
                mimeType: "audio/mp4",
            };
        } catch (error: any) {
            try {
                Sound.removeRecordBackListener();
            } catch {
                //
            }

            recorderActiveRef.current = false;
            setIsRecordingVoice(false);
            recordingUriRef.current = null;
            setRecordingMeter(0.12);

            Alert.alert("Không thể dừng ghi âm", error?.message || "Đã xảy ra lỗi.");
            return null;
        } finally {
            setVoiceBusy(false);
            recordTransitionRef.current = false;
        }
    }, [voiceBusy, isRecordingVoice, recordDurationMs]);

    const handlePlayVoicePreview = React.useCallback(
        async (voice: VoiceDraft) => {
            if (!voice?.uri || voiceBusy) return;

            setVoiceBusy(true);
            const sessionId = Date.now();
            playbackSessionRef.current = sessionId;

            try {
                await safeStopPlayer({ resetUi: false });

                playerStartingRef.current = true;

                await new Promise<void>((resolve) => {
                    setTimeout(() => resolve(), 220);
                });

                const uri = String(voice.uri).trim();
                previewUriRef.current = uri;

                try {
                    await Sound.setVolume?.(1.0);
                } catch {
                    //
                }

                await Sound.startPlayer(uri);

                if (playbackSessionRef.current !== sessionId) {
                    await safeStopPlayer({ resetUi: false });
                    return;
                }

                playerActiveRef.current = true;
                playerStartingRef.current = false;

                removePlaybackListenerSafe();
                Sound.addPlayBackListener((e: any) => {
                    if (playbackSessionRef.current !== sessionId) return;

                    const current = Number(e?.currentPosition ?? 0);
                    const duration = Number(e?.duration ?? voice.durationMs ?? 0);
                    const isFinished = !!e?.isFinished;

                    if ((duration > 0 && current >= duration - 100) || isFinished) {
                        playbackSessionRef.current += 1;
                        void safeStopPlayer({ resetUi: false });
                    }
                });
            } catch (error: any) {
                playerStartingRef.current = false;
                playerActiveRef.current = false;
                await safeStopPlayer({ resetUi: false });

                Alert.alert("Không thể phát", error?.message || "Đã xảy ra lỗi.");
                throw error;
            } finally {
                setVoiceBusy(false);
            }
        },
        [voiceBusy, removePlaybackListenerSafe, safeStopPlayer]
    );

    const handleStopVoicePreview = React.useCallback(async () => {
        playbackSessionRef.current += 1;
        await safeStopPlayer({ resetUi: false });
    }, [safeStopPlayer]);

    const handleSendVoice = React.useCallback(
        async (voice: VoiceDraft) => {
            if (!voice?.uri) return false;

            const durationSec = Math.max(1, Math.round((voice.durationMs || 0) / 1000));
            const replyId = replyTo?.id ?? 0;

            const ok = await sendVoiceFromFile(
                {
                    uri: voice.uri,
                    fileName: voice.fileName ?? "voice.m4a",
                    type: voice.mimeType ?? "audio/mp4",
                    durationSec,
                },
                replyId
            );

            if (!ok) {
                Alert.alert("Không thể gửi", "Gửi ghi âm thất bại.");
                return false;
            }

            setReplyTo(null);
            setRecordDurationMs(0);
            setRecordingMeter(0.12);

            pendingScrollToBottomRef.current = true;
            atBottomRef.current = true;
            scrollToBottom(true);

            return true;
        },
        [replyTo, sendVoiceFromFile, scrollToBottom]
    );

    const jumpToMessage = React.useCallback(
        (messageId: number) => {
            const targetId = Number(messageId);
            if (!targetId) return false;

            jumpTargetRef.current = targetId;
            jumpRunningRef.current = true;
            jumpTryCountRef.current = 0;

            const idxNow = renderData.findIndex(
                (it) => it.kind === "msg" && it.msg.id === targetId
            );

            if (idxNow >= 0) {
                requestAnimationFrame(() => {
                    listRef.current?.scrollToIndex({
                        index: idxNow,
                        animated: true,
                        viewPosition: 0.6,
                    });
                });
                jumpRunningRef.current = false;
                return true;
            }

            if (hasMore && !loadingMore && nextCursor) {
                const now = Date.now();
                if (now - jumpLastLoadAtRef.current > 220) {
                    jumpLastLoadAtRef.current = now;
                    loadMore();
                }
            }

            return true;
        },
        [renderData, hasMore, loadingMore, nextCursor, loadMore]
    );

    const tryLoadMore = React.useCallback(() => {
        if (!hasMore || loadingMore) return;
        if (!nextCursor) return;
        if (endReachedLockRef.current) return;

        endReachedLockRef.current = true;
        loadMore();

        setTimeout(() => {
            endReachedLockRef.current = false;
        }, 350);
    }, [hasMore, loadingMore, nextCursor, loadMore]);

    const onEndReached = React.useCallback(() => {
        tryLoadMore();
    }, [tryLoadMore]);

    const maybeAutoFill = React.useCallback(() => {
        if (!hasMore || loadingMore) return;
        if (!nextCursor) return;

        const viewportH = viewportHRef.current;
        const contentH = contentHRef.current;
        if (!viewportH || !contentH) return;

        if (contentH < viewportH + 80) {
            if (autoFillLockRef.current) return;
            autoFillLockRef.current = true;
            loadMore();
        }
    }, [hasMore, loadingMore, nextCursor, loadMore]);

    const onScroll = React.useCallback(
        (e: any) => {
            const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;

            atBottomRef.current = contentOffset.y <= 40;

            if (atBottomRef.current && lastMsgId > 0) {
                void commitReadUpTo(lastMsgId);
            }

            if (!hasMore || loadingMore) return;

            const distanceToOlderZone =
                contentSize.height - layoutMeasurement.height - contentOffset.y;

            if (distanceToOlderZone < 120) {
                tryLoadMore();
            }
        },
        [commitReadUpTo, hasMore, lastMsgId, loadingMore, tryLoadMore]
    );

    const onScrollToIndexFailed = React.useCallback((info: any) => {
        pendingScrollIndexRef.current = info.index;

        if (info.highestMeasuredFrameIndex > 0) {
            listRef.current?.scrollToIndex({
                index: info.highestMeasuredFrameIndex,
                animated: false,
            });
        }

        requestAnimationFrame(() => {
            const idx = pendingScrollIndexRef.current;
            if (idx == null) return;

            listRef.current?.scrollToIndex({
                index: idx,
                animated: true,
                viewPosition: 0.6,
            });

            pendingScrollIndexRef.current = null;
        });
    }, []);

    const onSend = React.useCallback(async () => {
        if (!allowChat) return false;

        const t = text
            .replace(/\r/g, "")
            .replace(/[ \t]+\n/g, "\n")
            .replace(/\n[ \t]+/g, "\n")
            .replace(/\n{3,}/g, "\n\n")
            .trim();

        if (!t) return false;

        pendingScrollToBottomRef.current = true;
        atBottomRef.current = true;

        const replyId = replyTo?.id ?? 0;
        const ok = await sendText(t, replyId);

        if (!ok) {
            pendingScrollToBottomRef.current = false;
            return false;
        }

        setText("");
        setReplyTo(null);
        scrollToBottom(true);

        return true;
    }, [allowChat, text, replyTo, sendText, scrollToBottom]);

    const onSendImages = React.useCallback(
        async (assets: Array<{ uri: string; fileName?: string; type?: string }>, caption = "") => {
            pendingScrollToBottomRef.current = true;
            atBottomRef.current = true;

            const replyId = replyTo?.id ?? 0;
            const ok = await sendMediaFromPicker(assets, caption, replyId);

            if (!ok) {
                pendingScrollToBottomRef.current = false;
                return false;
            }

            setReplyTo(null);
            scrollToBottom(true);
            return true;
        },
        [replyTo, sendMediaFromPicker, scrollToBottom]
    );

    const renderItem = React.useCallback(
        ({ item }: { item: RenderItem }) => {
            if (item.kind === "time_sep") return <TimeSeparator label={item.label} />;
            if (item.kind === "unread_sep") return <UnreadSeparator label={item.label} />;

            const msg = item.msg;

            if ((msg as any).type === "notify") {
                return <MessageMeta text={(msg as any).text ?? ""} />;
            }

            const meta = groupMeta.get(msg.id);
            if (!meta) return null;

            let seenText: string | null = null;
            if (msg.id === lastMyMsgId) {
                const seenCount = getSeenCountForMessage(msg.id, safeUserId);
                if (seenCount > 0) {
                    seenText = seenCount === 1 ? "Đã xem" : `${seenCount} người đã xem`;
                } else if ((msg as any)?.sendingStatus === "sending") {
                    seenText = "Đang gửi…";
                } else if ((msg as any)?.sendingStatus === "failed") {
                    seenText = "Gửi thất bại";
                }
            }

            const unread = isUnreadMessage({
                msg,
                currentUserId: safeUserId,
                firstUnreadMessageId,
                lastReadMessageId,
            });

            const isFirstUnread =
                firstUnreadIndexChron >= 0 &&
                messagesChron[firstUnreadIndexChron]?.id === msg.id;

            const showTimestamp = isFirstUnread || tsShown.has(msg.id);

            return (
                <ChatBubble
                    msg={msg}
                    currentUserId={safeUserId}
                    meta={meta}
                    isUnread={!!unread}
                    isFirstUnread={!!isFirstUnread}
                    showTimestamp={showTimestamp}
                    onToggleTimestamp={toggleTimestamp}
                    allowChat={allowChat ? 1 : 0}
                    seenText={seenText}
                    onRequestReply={(m) => setReplyTo(m)}
                    onJumpToMessage={jumpToMessage}
                    onDeleteMessage={async (m) => {
                        await sendDeleteMessage(m.id, true);
                    }}
                    onForwardMessage={() => { }}
                    onReact={() => { }}
                    onPlayVoiceMessage={handlePlayVoiceMessage}
                    onStopVoiceMessage={handleStopVoiceMessage}
                    isVoicePlaying={playingVoiceMessageId === msg.id}
                    voiceProgressMs={
                        playingVoiceMessageId === msg.id ? playingVoiceProgressMs : 0
                    }
                    voiceDurationMs={
                        playingVoiceMessageId === msg.id
                            ? playingVoiceDurationMs
                            : Math.max(
                                0,
                                Math.round(Number((msg as any)?.voice?.duration ?? 0) * 1000)
                            )
                    }
                />
            );
        },
        [
            groupMeta,
            safeUserId,
            firstUnreadMessageId,
            lastReadMessageId,
            firstUnreadIndexChron,
            messagesChron,
            tsShown,
            toggleTimestamp,
            allowChat,
            lastMyMsgId,
            getSeenCountForMessage,
            jumpToMessage,
            sendDeleteMessage,
            handlePlayVoiceMessage,
            handleStopVoiceMessage,
            playingVoiceMessageId,
            playingVoiceProgressMs,
            playingVoiceDurationMs,
        ]
    );

    const ListFooter = React.useMemo(() => {
        if (!loadingMore) return <View style={{ height: 8 }} />;
        return (
            <View style={styles.topLoader}>
                <ActivityIndicator />
                <Text style={styles.topLoaderText}>Đang tải thêm…</Text>
            </View>
        );
    }, [loadingMore]);

    const EmptyState = React.useCallback(() => {
        if (loading) return null;

        return (
            <Animated.View
                style={[
                    styles.emptyWrap,
                    {
                        opacity: emptyAnim,
                        transform: [
                            {
                                scale: emptyAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.98, 1],
                                }),
                            },
                        ],
                    },
                ]}
            >
                <View style={styles.emptyIcon}>
                    <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={22}
                        color="#6B7280"
                    />
                </View>

                <Text style={styles.emptyTitle}>Chưa có tin nhắn</Text>
                <Text style={styles.emptyDesc}>
                    Hãy gửi tin nhắn đầu tiên để bắt đầu cuộc trò chuyện.
                </Text>
            </Animated.View>
        );
    }, [loading, emptyAnim]);

    React.useEffect(() => {
        if (!jumpRunningRef.current) return;

        const targetId = jumpTargetRef.current;
        if (!targetId) {
            jumpRunningRef.current = false;
            return;
        }

        const idx = renderData.findIndex(
            (it) => it.kind === "msg" && it.msg.id === targetId
        );

        if (idx >= 0) {
            requestAnimationFrame(() => {
                listRef.current?.scrollToIndex({
                    index: idx,
                    animated: true,
                    viewPosition: 0.6,
                });
            });
            jumpRunningRef.current = false;
            return;
        }

        if (hasMore && !loadingMore && nextCursor) {
            jumpTryCountRef.current += 1;
            if (jumpTryCountRef.current > 25) {
                jumpRunningRef.current = false;
                return;
            }

            const now = Date.now();
            if (now - jumpLastLoadAtRef.current > 220) {
                jumpLastLoadAtRef.current = now;
                loadMore();
            }
            return;
        }

        jumpRunningRef.current = false;
    }, [renderData, hasMore, loadingMore, nextCursor, loadMore]);

    React.useEffect(() => {
        const isEmpty = !loading && renderData.length === 0;
        Animated.timing(emptyAnim, {
            toValue: isEmpty ? 1 : 0,
            duration: 180,
            useNativeDriver: true,
        }).start();
    }, [loading, renderData.length, emptyAnim]);

    React.useEffect(() => {
        if (firstUnreadIndexChron >= 0) {
            const id = messagesChron[firstUnreadIndexChron]?.id;
            if (id) {
                setTsShown((p) => {
                    const next = new Set(p);
                    next.add(id);
                    return next;
                });
            }
        }
    }, [firstUnreadIndexChron, messagesChron]);

    React.useEffect(() => {
        if (!room) return;
        if (didInitScrollRef.current) return;

        didInitScrollRef.current = true;

        requestAnimationFrame(() => {
            if (firstUnreadIndexInRender >= 0) {
                listRef.current?.scrollToIndex({
                    index: firstUnreadIndexInRender,
                    animated: true,
                    viewPosition: 0.6,
                });
                atBottomRef.current = false;
                return;
            }

            scrollToBottom(false);
            atBottomRef.current = true;

            if (lastMsgId > 0) {
                void commitReadUpTo(lastMsgId);
            }
        });
    }, [roomId, room, firstUnreadIndexInRender, scrollToBottom, lastMsgId, commitReadUpTo]);

    React.useEffect(() => {
        if (!loadingMore) endReachedLockRef.current = false;
    }, [loadingMore]);

    React.useEffect(() => {
        if (!loadingMore) autoFillLockRef.current = false;
        requestAnimationFrame(maybeAutoFill);
    }, [loadingMore, renderData.length, maybeAutoFill]);

    React.useEffect(() => {
        const last = messagesChron[messagesChron.length - 1];
        if (!last?.id || last.id <= 0) return;
        if (!atBottomRef.current) return;

        void commitReadUpTo(last.id);
    }, [messagesChron, commitReadUpTo]);

    React.useEffect(() => {
        if (!lastMsgId) return;

        const shouldScroll =
            pendingScrollToBottomRef.current || atBottomRef.current;
        if (!shouldScroll) return;

        if (lastMsgId <= lastScrollAnchorRef.current) return;
        lastScrollAnchorRef.current = lastMsgId;

        scrollToBottom(true);
        pendingScrollToBottomRef.current = false;
    }, [lastMsgId, scrollToBottom]);

    if (loading && !room) {
        return (
            <View style={[styles.screen, styles.center]}>
                <ActivityIndicator />
                <Text style={styles.muted}>Đang tải cuộc trò chuyện…</Text>
            </View>
        );
    }

    if (error && !room) {
        return (
            <View style={[styles.screen, styles.center]}>
                <Text style={styles.err}>{String(error)}</Text>
                <Text style={styles.retry} onPress={() => navigation?.goBack?.()}>
                    Quay lại
                </Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.screen}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
        >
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
                        title={room?.name ?? "Đoạn chat"}
                        subtitle={
                            room?.memberCount
                                ? `${room.memberCount} thành viên${socketStatus === WebSocket.OPEN ? "" : " • đang kết nối…"}`
                                : undefined
                        }
                        leftSlot={
                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    gap: 10,
                                }}
                            >
                                <Pressable
                                    onPress={() => {
                                        if (navigation.canGoBack()) {
                                            navigation.goBack();
                                        } else {
                                            navigation.navigate("ChatList");
                                        }
                                    }}
                                    style={({ pressed }) => [
                                        styles.backBtn,
                                        pressed && { opacity: 0.9 },
                                    ]}
                                >
                                    <Ionicons
                                        name="arrow-back"
                                        size={18}
                                        color="#FFFFFF"
                                    />
                                </Pressable>

                                <TouchableOpacity onPress={openProfile}>
                                    <View style={styles.headerAvatar}>
                                        {headerAvatarUri ? (
                                            <Image
                                                source={{ uri: headerAvatarUri }}
                                                style={styles.headerAvatarImg}
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <Ionicons
                                                name="chatbubble-ellipses-outline"
                                                size={18}
                                                color="#111827"
                                            />
                                        )}
                                    </View>
                                </TouchableOpacity>
                            </View>
                        }
                        rightActions={[
                            {
                                icon: "ellipsis-vertical",
                                onPress: openProfile,
                                accessibilityLabel: "Tuỳ chọn",
                            },
                        ]}
                    />
                </SafeAreaView>
            </LinearGradient>

            <FlatList
                ref={listRef}
                data={renderData}
                keyExtractor={(it) => it.key}
                renderItem={renderItem}
                inverted={hasMsgs}
                showsVerticalScrollIndicator={false}
                onEndReachedThreshold={0.2}
                onEndReached={onEndReached}
                ListFooterComponent={ListFooter}
                onScrollToIndexFailed={onScrollToIndexFailed}
                removeClippedSubviews
                initialNumToRender={18}
                maxToRenderPerBatch={18}
                windowSize={11}
                updateCellsBatchingPeriod={16}
                onScroll={onScroll}
                scrollEventThrottle={16}
                ListEmptyComponent={EmptyState}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
                maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
                contentContainerStyle={[
                    styles.listContent,
                    !hasMsgs && styles.listContentEmpty,
                    { paddingBottom: inputH + insets.bottom + 10 },
                ]}
                onLayout={(e) => {
                    viewportHRef.current = e.nativeEvent.layout.height;
                    maybeAutoFill();
                }}
                onContentSizeChange={(_, h) => {
                    contentHRef.current = h;
                    maybeAutoFill();
                }}
            />

            <View
                onLayout={(e) => setInputH(e.nativeEvent.layout.height)}
                style={{ paddingBottom: insets.bottom }}
            >
                <MessageInputBar
                    text={text}
                    setText={setText}
                    onSend={onSend}
                    onSendImages={onSendImages}
                    onSendLink={handleSendDetectedLink}
                    allowChat={allowChat}
                    replyTo={replyTo}
                    onCancelReply={() => setReplyTo(null)}
                    onInsertLink={handleOpenLinkModal}
                    onPickFiles={handlePickFiles}
                    onPickLocation={handlePickLocation}
                    onStartVoiceRecord={handleStartVoiceRecord}
                    onStopVoiceRecord={handleStopVoiceRecord}
                    onSendVoice={handleSendVoice}
                    onPlayVoicePreview={handlePlayVoicePreview}
                    onStopVoicePreview={handleStopVoicePreview}
                    recordingMeter={recordingMeter}
                    recordingDurationMs={recordDurationMs}
                />
            </View>

            <Modal
                visible={linkModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setLinkModalVisible(false)}
            >
                <View style={linkStyles.overlay}>
                    <View style={linkStyles.card}>
                        <Text style={linkStyles.title}>Gửi liên kết</Text>

                        <TextInput
                            value={linkValue}
                            onChangeText={setLinkValue}
                            placeholder="https://example.com"
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="url"
                            style={linkStyles.input}
                            placeholderTextColor="#94A3B8"
                        />

                        <View style={linkStyles.actions}>
                            <Pressable
                                onPress={() => setLinkModalVisible(false)}
                                style={({ pressed }) => [
                                    linkStyles.btnGhost,
                                    pressed && { opacity: 0.75 },
                                ]}
                            >
                                <Text style={linkStyles.btnGhostText}>Huỷ</Text>
                            </Pressable>

                            <Pressable
                                onPress={handleSubmitLink}
                                style={({ pressed }) => [
                                    linkStyles.btnPrimary,
                                    pressed && { opacity: 0.85 },
                                ]}
                            >
                                <Text style={linkStyles.btnPrimaryText}>Gửi</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
}

export default function ChatPageScreens(props: any) {
    const roomId: number = Number(props?.route?.params?.roomId ?? 0);
    const seedRoom = React.useMemo(
        () => coerceSeedRoom(props?.route?.params?.seedRoom),
        [props?.route?.params?.seedRoom]
    );
    const { currentUserId } = useChatSocket();

    React.useEffect(() => {
        //
    }, [props?.route?.params]);

    if (!roomId) {
        return (
            <View style={[styles.screen, styles.center]}>
                <Text style={styles.err}>Room không hợp lệ</Text>
            </View>
        );
    }

    if (!currentUserId) {
        return (
            <View style={[styles.screen, styles.center]}>
                <ActivityIndicator />
                <Text style={styles.muted}>Đang tải tài khoản…</Text>
            </View>
        );
    }

    return (
        <ChatPageInner
            roomId={roomId}
            currentUserId={currentUserId}
            navigation={props?.navigation}
            route={props?.route}
            seedRoom={seedRoom}
        />
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#F3F4F6" },
    center: { alignItems: "center", justifyContent: "center" },

    muted: { marginTop: 8, color: "rgba(17,24,39,0.6)" },
    err: { color: "#B91C1C", fontWeight: "600" },
    retry: { marginTop: 10, color: "#2563EB", fontWeight: "600" },

    headerGradient: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    headerAvatar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    headerAvatarImg: {
        width: 34,
        height: 34,
    },

    backBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.18)",
    },

    emptyWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
    },
    emptyIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "rgba(17,24,39,0.06)",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
    },
    emptyDesc: {
        marginTop: 6,
        fontSize: 13,
        color: "rgba(17,24,39,0.55)",
        textAlign: "center",
        lineHeight: 18,
    },

    listContent: {
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: 8,
    },
    listContentEmpty: {
        flexGrow: 1,
        justifyContent: "center",
    },

    topLoader: {
        paddingVertical: 10,
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
    },
    topLoaderText: {
        color: "rgba(17,24,39,0.55)",
        fontSize: 12,
    },
});

const linkStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(15,23,42,0.35)",
        justifyContent: "center",
        paddingHorizontal: 20,
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 16,
    },
    title: {
        fontSize: 16,
        fontWeight: "800",
        color: "#0F172A",
        marginBottom: 12,
    },
    input: {
        minHeight: 46,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(15,23,42,0.08)",
        paddingHorizontal: 14,
        color: "#0F172A",
        fontSize: 15,
        backgroundColor: "#F8FAFC",
    },
    actions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 10,
        marginTop: 14,
    },
    btnGhost: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: "#F1F5F9",
    },
    btnGhostText: {
        color: "#334155",
        fontWeight: "700",
    },
    btnPrimary: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: "#2563EB",
    },
    btnPrimaryText: {
        color: "#FFFFFF",
        fontWeight: "800",
    },
});
