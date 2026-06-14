import * as React from "react";
import { Alert } from "react-native";
import {
    useNavigation,
    useRoute,
    RouteProp,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { mediaUrl } from "../../../shared/config/media";
import { ChatStackParamList } from "../../../app/navigation/types/ChatStackParamList";
import { chatSocket } from "../socket/chatSocket";


type PendingMessage = {
    text: string;
};

type PrivateComposeRouteProp = RouteProp<ChatStackParamList, "PrivateCompose">;
type ChatNavigationProp = NativeStackNavigationProp<ChatStackParamList>;

export function usePrivateComposeScreen() {
    const navigation = useNavigation<ChatNavigationProp>();
    const route = useRoute<PrivateComposeRouteProp>();

    const { userIdTarget, fullName, avatarSlug } = route.params;

    const [text, setText] = React.useState("");
    const [creatingRoom, setCreatingRoom] = React.useState(false);

    const pendingMessageRef = React.useRef<PendingMessage | null>(null);
    const isCreatingPrivateRoomRef = React.useRef(false);
    const createRoomTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

    const getAvatarUrl = React.useCallback((slug: string | null) => {
        if (!slug) return null;
        return mediaUrl(slug);
    }, []);

    const resetCreateState = React.useCallback(() => {
        isCreatingPrivateRoomRef.current = false;
        setCreatingRoom(false);

        if (createRoomTimeoutRef.current) {
            clearTimeout(createRoomTimeoutRef.current);
            createRoomTimeoutRef.current = null;
        }
    }, []);

    const handleSend = React.useCallback(() => {
        const content = text.trim();

        if (!content) {
            return;
        }

        if (!userIdTarget) {
            Alert.alert("Thông báo", "Không tìm thấy người nhận.");
            return;
        }

        if (creatingRoom) {
            return;
        }

        if (chatSocket.status !== WebSocket.OPEN) {
            Alert.alert("Thông báo", "Kết nối chat chưa sẵn sàng.");
            return;
        }

        pendingMessageRef.current = { text: content };
        isCreatingPrivateRoomRef.current = true;
        setCreatingRoom(true);

        const ok = chatSocket.send({
            type: "room_participants",
            action: "create_room",
            room: {
                type: "PRIVATE",
            },
            participants: [{ userId: userIdTarget }],
        });

        if (!ok) {
            pendingMessageRef.current = null;
            resetCreateState();
            Alert.alert("Thông báo", "Không thể tạo cuộc trò chuyện.");
            return;
        }

        createRoomTimeoutRef.current = setTimeout(() => {
            if (isCreatingPrivateRoomRef.current) {
                pendingMessageRef.current = null;
                resetCreateState();
                Alert.alert("Thông báo", "Tạo phòng chat quá lâu, vui lòng thử lại.");
            }
        }, 10000);
    }, [text, userIdTarget, creatingRoom, resetCreateState]);

    React.useEffect(() => {
        const unsubscribe = chatSocket.subscribe((ws: any) => {
            try {
                const type = ws?.type;
                const payload = ws?.payload;

                if (!payload) return;

                if (
                    type === "room_created" &&
                    isCreatingPrivateRoomRef.current &&
                    pendingMessageRef.current &&
                    payload?.id
                ) {
                    const firstMessage = pendingMessageRef.current.text;

                    const sent = chatSocket.send({
                        type: "message",
                        message: {
                            chatRoomId: payload.id,
                            content: {
                                type: "text",
                                text: firstMessage,
                                mentions: [],
                            },
                            replyToId: 0,
                        },
                    });

                    if (!sent) {
                        resetCreateState();
                        Alert.alert(
                            "Thông báo",
                            "Đã tạo phòng nhưng không gửi được tin nhắn đầu tiên."
                        );
                        return;
                    }

                    pendingMessageRef.current = null;
                    setText("");
                    resetCreateState();

                    navigation.replace("ChatPageScreens", {
                        roomId: payload.id,
                    });
                }
            } catch (err) {
                console.error("PrivateCompose socket parse error:", err);
                resetCreateState();
            }
        });

        return () => {
            unsubscribe();

            if (createRoomTimeoutRef.current) {
                clearTimeout(createRoomTimeoutRef.current);
                createRoomTimeoutRef.current = null;
            }
        };
    }, [navigation, resetCreateState]);

    return {
        userIdTarget,
        fullName,
        avatarSlug,
        avatarUrl: getAvatarUrl(avatarSlug ?? null),
        text,
        setText,
        creatingRoom,
        handleSend,
    };
}