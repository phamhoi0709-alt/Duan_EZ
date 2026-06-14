export type ChatRoomParticipant = {
    id: number;
    fullName: string;
    avatarSlug: string | null;
};

export type ChatRoomParticipantsQuery = {
    id: number;
    page?: number;
    pageSize?: number;
    limit?: number;
    keyword?: string;
};

export type ChatRoomParticipantsResponse = {
    page?: number;
    pageSize?: number;
    limit?: number;
    totalCount?: number;
    list: ChatRoomParticipant[];
    hasMore?: boolean;
    nextCursor?: string | null;
};


export type UserInfoChat = {
    id: number;
    fullName: string;
    email: string | null;
    phoneNumber: string | null;
    gender: number | null;
    genderText: string | null;
    createdTime: string | null;
    premium: number | null;
    premiumText: string | null;
    slug: string | null;
    birthday: string | null;
};

export type FetchPrivateRoomResult =
    | { found: true; room: any }
    | { found: false };


export type SelectableChatUser = {
    id: number;
    fullName: string;
    email: string | null;
    phoneNumber: string | null;
    gender: number | null;
    genderText: string | null;
    createdTime: string | null;
    premium: number | null;
    premiumText: string | null;
    slug: string | null;
    birthday: string | null;
};

export type PaginatedChatUsersPayload = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: SelectableChatUser[];
};