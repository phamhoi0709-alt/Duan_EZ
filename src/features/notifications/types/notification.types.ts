export type NotificationType =
    | "CHAT_MESSAGE"
    | "POST_COMMENT"
    | "COMMUNITY_ORDER_CREATED"
    | "COURSE_ORDER_CREATED"
    | "COURSE_PURCHASE_REQUEST"
    | "COURSE_ORDER_REQUESTED"
    | "COURSE_PAYMENT_CREATED"
    | "TASK_REMINDER"
    | string;

export type NotificationEntityType =
    | "CHAT_ROOM"
    | "POST"
    | "COMMUNITY_PAYMENT"
    | "COURSE_PAYMENT"
    | "COURSE"
    | string;

export type NotificationFilterType =
    | "ALL"
    | "CHAT_MESSAGE"
    | "POST_COMMENT"
    | "COMMUNITY_ORDER_CREATED"
    | "TASK_REMINDER";

export interface NotificationData {
    url?: string | null;
    type?: string | null;
    roomId?: string | null;
    deeplink?: string | null;
    entityId?: number | null;
    senderId?: number | null;
    accountId?: number | null;
    messageId?: string | null;
    entityType?: NotificationEntityType | null;
    collapseKey?: string | null;
    notificationId?: number | null;
    buyerId?: number | null;
    paymentId?: number | null;
    communityId?: number | null;
    [key: string]: any;
}

export interface NotificationItemModel {
    notificationId: number;
    receiverId: number;
    senderId: number;
    type: NotificationType;
    entityId: number | null;
    entityType: NotificationEntityType | null;
    title: string;
    content: string;
    imageUrl: string | null;
    url: string | null;
    isRead: number;
    createdAt: string;
    deeplink: string | null;
    messageId: string | null;
    roomId: string | null;
    data: NotificationData | null;
}

export interface NotificationListPayload {
    page: number;
    pageSize: number;
    totalCount: number;
    unreadCount?: number;
    totalUnread?: number;
    list: NotificationItemModel[];
}

export interface NotificationListResponse {
    code: number;
    message: string;
    payload: NotificationListPayload;
}

export interface NotificationQuery {
    page?: number;
    size?: number;
}
