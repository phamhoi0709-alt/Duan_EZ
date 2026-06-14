export type ChatSenderUi = {
    id: number;
    fullName: string;
    avatarUri?: string | null;
};

export type ChatMessageUiType =
    | "text"
    | "link"
    | "media"
    | "file"
    | "location"
    | "voice"
    | "notify";

export type MediaItemUi = {
    fileId: number;
    mediaType?: string;
    extension?: string;
    url?: string | null;
    slug?: string | null;
    thumbnail?: string | null;
    title?: string | null;
    description?: string | null;
    name?: string;
    size?: number;
    mimeType?: string;
};

export type FileItemUi = {
    fileId: number;
    name: string;
    size: number;
    extension: string;
    mimeType: string;
    url?: string | null;
    slug?: string | null;
};

export type LinkUi = {
    url: string;
    domain?: string;
    title?: string;
    description?: string;
    thumbnail?: string;
};

export type LocationUi = {
    lat: number;
    lng: number;
    label?: string;
};

export type VoiceUi = {
    fileId: number;
    duration: number;
    url?: string | null;
    slug?: string | null;
};

export type ChatReactionUi = {
    id?: number | string;
    emoji: string;
    userId?: number;
};

export type ChatMessageUi = {
    id: number;
    chatRoomId: number;

    sender: ChatSenderUi;
    type: ChatMessageUiType;

    text?: string;

    replyToId?: number;
    replyTo?: ChatMessageUi | null;

    link?: LinkUi;
    mediaItems?: MediaItemUi[];
    fileItems?: FileItemUi[];
    location?: LocationUi;
    voice?: VoiceUi;
    reactions?: ChatReactionUi[];

    addedTime: number;
    isEdited?: boolean;
    isDeleted?: boolean;

    clientTempId?: string;
    sendingStatus?: "sending" | "sent" | "failed";
};

export type ChatRoomUi = {
    id: number;
    name: string;
    type: string;
    status: number;
    memberCount: number;
    unreadCount: number;
    allowChat: number;
    avatarSlug?: string | null;
    isMuted?: boolean;
    userAdminId?: number | null;
    userId?: number | null;
};

export type RenderItem =
    | { kind: "unread_sep"; key: string; label: string }
    | { kind: "time_sep"; key: string; label: string }
    | { kind: "msg"; key: string; msg: ChatMessageUi };