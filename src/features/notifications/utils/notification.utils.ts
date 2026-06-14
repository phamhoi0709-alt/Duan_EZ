import type {
    NotificationFilterType,
    NotificationItemModel,
    NotificationType,
} from "../types/notification.types";

const FILE_BASE_URL = "https://account.ezsharing.vn/user-file";

export function buildNotificationImageUrl(imageUrl?: string | null) {
    if (!imageUrl) return null;
    if (/^https?:\/\//i.test(imageUrl)) return imageUrl;

    const clean = String(imageUrl).replace(/^\/+/, "");
    return `${FILE_BASE_URL}?slug=${encodeURIComponent(clean)}`;
}

export function getNotificationMeta(type?: NotificationType) {
    switch (type) {
        case "CHAT_MESSAGE":
            return {
                label: "Tin nhắn",
                shortLabel: "CHAT",
            };
        case "POST_COMMENT":
            return {
                label: "Bình luận",
                shortLabel: "CMT",
            };
        case "COMMUNITY_ORDER_CREATED":
            return {
                label: "Đơn hàng",
                shortLabel: "ORDER",
            };
        case "COURSE_ORDER_CREATED":
        case "COURSE_PURCHASE_REQUEST":
        case "COURSE_ORDER_REQUESTED":
        case "COURSE_PAYMENT_CREATED":
            return {
                label: "Mua khóa học",
                shortLabel: "COURSE",
            };
        case "TASK_REMINDER":
            return {
                label: "Nhắc nhở",
                shortLabel: "REMIND",
            };
        default:
            return {
                label: "Hệ thống",
                shortLabel: "SYS",
            };
    }
}

export function formatNotificationTime(value?: string | null) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const now = Date.now();
    const diffMs = now - date.getTime();

    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (diffMs < minute) return "Vừa xong";
    if (diffMs < hour) return `${Math.floor(diffMs / minute)} phút trước`;
    if (diffMs < day) return `${Math.floor(diffMs / hour)} giờ trước`;

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, "0");
    const ii = String(date.getMinutes()).padStart(2, "0");

    return `${dd}/${mm}/${yyyy} ${hh}:${ii}`;
}

export function isUnread(item: NotificationItemModel) {
    return Number(item.isRead) === 0;
}

export function toNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === "") return null;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
}

export const NOTIFICATION_FILTERS: Array<{
    label: string;
    value: NotificationFilterType;
}> = [
        { label: "Tất cả", value: "ALL" },
        { label: "Tin nhắn", value: "CHAT_MESSAGE" },
        { label: "Nhắc nhở", value: "TASK_REMINDER" },
        { label: "Bình luận", value: "POST_COMMENT" },
        { label: "Đơn hàng", value: "COMMUNITY_ORDER_CREATED" },
    ];
