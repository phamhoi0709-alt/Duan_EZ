import type { NavigatorScreenParams } from "@react-navigation/native";
import type { ChatStackParamList } from "./ChatStackParamList";
import { ProfileStackParamList } from "./ProfileStackParamList";
import type { NotificationItemModel } from "../../../features/notifications/types/notification.types";

export type HomeTabParamList = {
    Chat: NavigatorScreenParams<ChatStackParamList> | undefined;
    Bio: undefined;
    Home: undefined;
    Orders: undefined;
    Roadmap: undefined;
};

export type RootStackParamList = {
    Boot: undefined;
    Login: undefined;
    DomainInput: undefined;
    HomeTabs: NavigatorScreenParams<HomeTabParamList> | undefined;

    Notification: undefined;
    NotificationDetail: {
        item?: NotificationItemModel;
        notificationId?: number;
        title?: string;
        content?: string;
        type?: string;
        createdAt?: string;
        imageUrl?: string | null;
        deeplink?: string | null;
        url?: string | null;
        data?: Record<string, any> | string | null;
    };
    ProfileStack: NavigatorScreenParams<ProfileStackParamList> | undefined;
    CourseList: undefined;
    CourseDetail: { courseId: number };
    BookingList: undefined;
    ShopProductList: undefined;
    CommunityList: undefined;
    AffiliateList: undefined;
    ContactDetail: { contactId: number };
    TagDetail: { tagId: string; tagName: string };
    TagEmail: { tagId: string };
    AddNote: { contactId: number; email?: string; fullName?: string };

    // BioLink screens
    BioLinkAnalyticsScreen: {
        item: any;
        baseDomain: string;
        initialStartDate: string;
        initialEndDate: string;
    };
    SharePlatformScreen: {
        currentUrl: string;
    };
    ShareFollowerScreen: {
        currentUrl: string;
        bioLinkTitle: string;
    };
    ShareQRScreen: {
        currentUrl: string;
        bioLinkTitle?: string;
    };
};
