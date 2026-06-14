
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
    mentions: ChatMention[]; // deserializer cần
};

export type ChatSendMediaItem = {
    fileId: number;
    type: string; // "image" | "video" ... (tuỳ bạn)
    extension: string; // "jpg" | "png" ...
};

export type ChatSendMediaContent = {
    type: "media";
    caption: string; // deserializer .get("caption").asText() => bắt buộc có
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
    caption: string; // bắt buộc có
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

/** union content gửi đi */
export type ChatSendContent =
    | ChatSendTextContent
    | ChatSendLinkContent
    | ChatSendMediaContent
    | ChatSendFileContent
    | ChatSendLocationContent
    | ChatSendVoiceContent;

/** message body gửi đi */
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


export type ChatSenderApi = {
    id: number;
    fullName: string;
    avatarSlug: string | null;
};

export type ChatContentApi =
    | { type: "text"; text: string; mentions?: ChatMention[] }
    | {
        type: "link";
        text: string;
        link: string;
        domain: string;
        title: string;
        description: string;
        thumbnail: string;
        mentions?: ChatMention[];
    }
    | {
        type: "media";
        caption: string;
        items: { fileId: number; type: string; extension: string }[];
    }
    | {
        type: "file";
        caption: string;
        items: {
            fileId: number;
            name: string;
            size: number;
            extension: string;
            mimeType: string;
        }[];
    }
    | { type: "location"; lat: number; lng: number; label: string }
    | { type: "voice"; fileId: number; duration: number }
    | { type: string;[k: string]: any };

export type ChatMessageApi = {
    id: number;
    chatRoomId: number;
    replyTo: any | null;
    sender: ChatSenderApi;
    content: ChatContentApi;
    addedTime: string;
    updatedTime: string | null;
    isEdited: boolean;
    isDeleted: boolean;
};

export type ChatRoomDetailPaging = {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
};

export type ChatRoomReadState = {
    userId: number;
    lastReadMessageId: number;
    lastReadAt: string | null;
    unreadCount: number;
};

export type ChatRoomUnreadMeta = {
    firstUnreadMessageId: number | null;
    separatorLabel: string;
};

export type ChatRoomMember = {
    id: number;
    fullName: string;
    avatarSlug: string | null;
};

export type ChatPinnedMessageApi = ChatMessageApi;

export type ChatRoomDetailRoom = {
    id: number;
    name: string;
    refId: number | null;
    avatarSlug: string | null;
    type: "SYSTEM" | "COMMUNITY" | "GROUP" | "DIRECT" | "FORUM" | "PRIVATE" | string;
    status: number;

    unreadCount: number;
    allowChat: number;
    lastMessageTime: string | null;

    messages: ChatMessageApi[];
    pinnedMessages: ChatPinnedMessageApi[];

    memberCount: number;

    lastMessageId: number | null;
    lastMessageType: string | null;
    lastMessageSenderId: number | null;
    lastMessagePreview: string | null;
    lastMessageSenderName: string | null;

    themeColorKey: string | null;
    fontScale: number | null;
    bubbleStyle: string | null;
    wallpaperKey: string | null;

    userIdAdmin: number | null;

    members: ChatRoomMember[];
};

export type ChatRoomDetailPayload = {
    room: ChatRoomDetailRoom;
    paging: ChatRoomDetailPaging;
    readState: ChatRoomReadState;
    unreadMeta: ChatRoomUnreadMeta;
    serverTime: string;
    isMuted: boolean | null;
    userAdminId: number | null;
};

