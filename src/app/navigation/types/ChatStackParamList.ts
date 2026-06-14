import { ChatRoomResourceType } from "../../../features/chat/types/chatRoomResource.types";

export type ChatStackParamList = {
    ChatList: undefined;
    ChatPageScreens: {
        roomId: number;
        mid?: number;
    };
    ChatUserProfile: {
        fullName?: string;
        subtitle?: string;
        avatarUri?: string | null;
        roomId?: number;
        memberCount?: number;
        type?: string;
        mute?: boolean;
        userId?: number;
        userAdminId?: number;
    };
    ChatSearchScreens: undefined;
    SearchMembersScreen: {
        roomId: number;
        roomName: string;
        isAdmin: boolean;
        canManageGroup: boolean;
        currentUserId: number | null;
        userAdminId: number | null;
    };

    ChatRoomResourcesScreen: {
        roomId: number;
        roomName?: string;
        initialType?: ChatRoomResourceType;
    };

    PrivateCompose: {
        userIdTarget: number;
        fullName: string;
        avatarSlug?: string | null;
    };

    CreateGroup: undefined;

    AddNote: {
        contactId: number;
        email?: string;
        fullName?: string;
    };
};
