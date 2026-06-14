import type { ChatMessageApi } from "./chatDetail.types";

export type ChatMention = {
    userId: number;
    display: string;
    startIndex: number;
    endIndex: number;
};

export type ChatSendTextContent = {
    type: "text";
    text: string;
    mentions: ChatMention[];
};

export type ChatSendLinkContent = {
    type: "link";
    text: string;
    link: string;
    domain: string;
    title: string;
    description: string;
    thumbnail: string;
    mentions: ChatMention[]; // luôn gửi []
};

export type ChatSendMediaItem = {
    fileId: number;
    type: string;       // "image" | "video" ... (FE/BE tự quy ước)
    extension: string;  // "jpg" | "png" ...
};

export type ChatSendMediaContent = {
    type: "media";
    caption: string; // BE node.get("caption").asText() => bắt buộc có ("" ok)
    items: ChatSendMediaItem[];
};

export type ChatSendFileItem = {
    fileId: number;
    name: string;
    size: number;
    extension: string;
    mimeType: string;
};

export type ChatSendFileContent = {
    type: "file";
    caption: string; // bắt buộc có ("" ok)
    items: ChatSendFileItem[];
};

export type ChatSendLocationContent = {
    type: "location";
    lat: number;
    lng: number;
    label: string;
};

export type ChatSendVoiceContent = {
    type: "voice";
    fileId: number;
    duration: number;
};

export type ChatSendContent =
    | ChatSendTextContent
    | ChatSendLinkContent
    | ChatSendMediaContent
    | ChatSendFileContent
    | ChatSendLocationContent
    | ChatSendVoiceContent
    | { type: string;[k: string]: any }; // fallback (nếu sau này thêm loại mới)

export type ChatSendMessageBody = {
    chatRoomId: number;
    replyToId: number;
    content: ChatSendContent;
};

export type ChatSendMessageEnvelope = {
    type: "message";
    message: ChatSendMessageBody;
};

export type ChatSendReadEnvelope = {
    type: "read";
    roomId: number;
    lastReadMessageId: number;
};

export type ChatOutgoingWsEvent = ChatSendMessageEnvelope | ChatSendReadEnvelope;

/** ====== INCOMING (server -> client) ====== */
export type ChatIncomingMessageEnvelope = {
    type: "message";
    payload: ChatMessageApi;
};

export type ChatIncomingReadPayload = {
    roomId: number;
    userId: number;
    lastReadMessageId: number;
    updatedTime?: string;
};

export type ChatIncomingReadEnvelope = {
    type: "read";
    payload: ChatIncomingReadPayload;
};

export type ChatIncomingWsEvent =
    | ChatIncomingMessageEnvelope
    | ChatIncomingReadEnvelope
    | { type: string;[k: string]: any };


export type RoomUpdateRequest = {
    type: "room_update";
    action: "update_info";
    chatRoomId: number;
    changes: {
        name?: string | null;
        allowChat?: 0 | 1;
        imageSlug?: string | null;
        themeColorKey?: string | null;
    };
};

export type RoomUpdatedResponse = {
    type: "room_updated";
    payload: {
        action: "update_info";
        chatRoomId: number;
        updatedBy: number;
        operator: {
            id: number;
            fullName: string;
            avatarSlug: string | null;
        };
        changes: {
            name?: string | null;
            allowChat?: 0 | 1 | null;
            imageSlug?: string | null;
            themeColorKey?: string | null;
        };
        updatedTime: string;
    };
};