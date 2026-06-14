export type ChatRoomType =
    | "SYSTEM"
    | "COMMUNITY"
    | "GROUP"
    | "DIRECT"
    | "FORUM"
    | "PRIVATE"
    | string;

export type UserResponse = {
    id: number;
    fullName: string;
    avatarSlug: string | null;
};

export type ChatRoom = {
    id: number;
    refId?: number | null;

    name: string;
    avatarSlug?: string | null;
    type?: ChatRoomType | null;
    status?: number;

    allowChat?: number;
    unreadCount?: number;
    memberCount?: number;

    lastMessageTime?: string | null;
    lastMessageId?: number | null;
    lastMessageType?: string | null;
    lastMessageSenderId?: number | null;
    lastMessageSenderName?: string | null;
    lastMessagePreview?: string | null;
    lastMessage?: string | null;
    lastTime?: string | null;

    messages?: any[] | null;
    pinnedMessages?: any[] | null;
    members?: UserResponse[];

    themeColorKey?: string | null;
    fontScale?: number | null;
    bubbleStyle?: string | null;
    wallpaperKey?: string | null;
    userIdAdmin?: number | null;

    isMuted?: boolean;
};

export type Paginated<T> = {
    items: T[];
    total: number;
    page?: number;
    limit?: number;
};

export type ChatRoomQuery = {
    limit?: number;
    type?: string;
    name?: string;
    cursor?: string | null;
};

export type CursorPaged<T> = {
    list: T[];
    hasMore: boolean;
    nextCursor: string | null;
};