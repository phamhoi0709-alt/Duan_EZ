import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import type { ChatMessageUi, RenderItem } from "../types/chatUi.types";
import type { ChatMessageApi } from "../types/chatDetail.types";
import { mediaUrl } from "../../../shared/config/media";

dayjs.extend(customParseFormat);

export const TIME_GAP_MINUTES = 5;

export type GroupMeta = {
    isGroupStart: boolean;
    isGroupEnd: boolean;
    compactTop: boolean;
    showAvatar: boolean;
    showTail: boolean;
    showSenderName: boolean;
};

export function parseApiTimeToMs(s: string | null | undefined) {
    if (!s) return 0;

    const d1 = dayjs(s, "YYYY-MM-DD HH:mm:ss", true);
    if (d1.isValid()) return d1.valueOf();

    const d2 = dayjs(s, "YYYY-MM-DD HH:mm:ss.SSS", true);
    if (d2.isValid()) return d2.valueOf();

    const d3 = dayjs(s);
    if (d3.isValid()) return d3.valueOf();

    return 0;
}

export function formatTimeSepLabel(epochMs: number) {
    const d = dayjs(epochMs);
    const now = dayjs();

    if (d.isSame(now, "day")) {
        return d.format("HH:mm");
    }

    if (d.isSame(now.subtract(1, "day"), "day")) {
        return `Hôm qua, ${d.format("HH:mm")}`;
    }

    if (d.isSame(now, "year")) {
        return d.format("DD/MM, HH:mm");
    }

    return d.format("DD/MM/YYYY, HH:mm");
}

function mapReplyPreviewToUi(rt: any): ChatMessageUi | null {
    if (!rt || typeof rt !== "object") return null;

    const content: any = rt?.content ?? {};
    const rawType = String(content?.type ?? "text").trim().toLowerCase();

    const senderId = Number(rt?.sender?.id ?? 0);
    const senderName = String(rt?.sender?.fullName ?? "");
    const isSystem = senderId === 0 || senderName.toLowerCase() === "system";

    const type =
        rawType === "notify" || (isSystem && rawType === "text") ? "notify" : rawType;

    const base: any = {
        id: Number(rt?.id ?? 0),
        chatRoomId: Number(rt?.chatRoomId ?? 0),
        sender: {
            id: senderId,
            fullName: senderName || (isSystem ? "System" : "Người dùng"),
            avatarUri: rt?.sender?.avatarSlug ? mediaUrl(rt.sender.avatarSlug) : null,
        },
        type,
        addedTime: parseApiTimeToMs(rt?.addedTime),
        isEdited: !!rt?.isEdited,
        isDeleted: !!rt?.isDeleted,
    };

    if (type === "notify") {
        return {
            ...base,
            text: String(content?.text ?? ""),
        } as ChatMessageUi;
    }

    if (type === "text") {
        return {
            ...base,
            text: String(content?.text ?? ""),
        } as ChatMessageUi;
    }

    if (type === "link") {
        return {
            ...base,
            text: String(content?.text ?? ""),
            link: {
                url: String(content?.link ?? ""),
                domain: content?.domain ?? "",
                title: content?.title ?? "",
                description: content?.description ?? "",
                thumbnail: content?.thumbnail ?? "",
            },
        } as ChatMessageUi;
    }

    if (type === "media") {
        const items = Array.isArray(content?.items) ? content.items : [];
        return {
            ...base,
            text: String(content?.caption ?? ""),
            mediaItems: items.map((it: any) => ({
                fileId: Number(it?.fileId ?? 0),
                mediaType: it?.type ?? "",
                extension: it?.extension ?? "",
                url: it?.url ? mediaUrl(it.url) : null,
                slug: it?.slug ?? null,
                thumbnail: it?.thumbnail ? mediaUrl(it.thumbnail) : null,
                title: it?.title ?? null,
                description: it?.description ?? null,
            })),
        } as ChatMessageUi;
    }

    if (type === "file") {
        const items = Array.isArray(content?.items) ? content.items : [];
        return {
            ...base,
            text: String(content?.caption ?? ""),
            fileItems: items.map((it: any) => ({
                fileId: Number(it?.fileId ?? 0),
                name: it?.name ?? "File",
                size: Number(it?.size ?? 0),
                extension: it?.extension ?? "",
                mimeType: it?.mimeType ?? "",
                url: it?.url ?? null,
                slug: it?.slug ?? null,
            })),
        } as ChatMessageUi;
    }

    if (type === "location") {
        return {
            ...base,
            text: String(content?.label ?? ""),
            location: {
                lat: Number(content?.lat ?? 0),
                lng: Number(content?.lng ?? 0),
                label: String(content?.label ?? ""),
            },
        } as ChatMessageUi;
    }

    if (type === "voice") {
        return {
            ...base,
            text: "",
            voice: {
                fileId: Number(content?.fileId ?? 0),
                duration: Number(content?.duration ?? 0),
                url: content?.url ?? null,
                slug: content?.slug ?? null,
            },
        } as ChatMessageUi;
    }

    return {
        ...base,
        type: "text",
        text: "",
    } as ChatMessageUi;
}

/**
 * Mapper: ChatMessageApi -> ChatMessageUi
 */
export function mapApiMessageToUi(m: ChatMessageApi): ChatMessageUi {
    const c: any = m.content || {};
    const rawType = String(c.type || "text").trim().toLowerCase();

    const senderId = Number(m.sender?.id ?? 0);
    const senderName = String(m.sender?.fullName ?? "");
    const isSystem = senderId === 0 || senderName.toLowerCase() === "system";

    const ct =
        rawType === "notify" || (isSystem && rawType === "text") ? "notify" : rawType;

    const ui: any = {
        id: Number(m.id ?? 0),
        chatRoomId: Number(m.chatRoomId ?? 0),
        sender: {
            id: senderId,
            fullName: senderName || (isSystem ? "System" : "Người dùng"),
            avatarUri: m.sender?.avatarSlug ? mediaUrl(m.sender.avatarSlug) : null,
        },
        type: ct,
        addedTime: parseApiTimeToMs(m.addedTime),
        isEdited: !!m.isEdited,
        isDeleted: !!m.isDeleted,
        replyTo: mapReplyPreviewToUi((m as any)?.replyTo),
        replyToId: Number((m as any)?.replyTo?.id ?? 0) || undefined,
    };

    if (ct === "notify") {
        ui.text = c.text ?? "";
        return ui as ChatMessageUi;
    }

    if (ct === "text") {
        ui.text = c.text ?? "";
        return ui as ChatMessageUi;
    }

    if (ct === "link") {
        ui.text = c.text ?? "";
        ui.link = {
            url: c.link ?? "",
            domain: c.domain ?? "",
            title: c.title ?? "",
            description: c.description ?? "",
            thumbnail: c.thumbnail ?? "",
        };
        return ui as ChatMessageUi;
    }

    if (ct === "media") {
        ui.text = c.caption ?? "";
        ui.mediaItems = Array.isArray(c.items)
            ? c.items.map((it: any) => ({
                fileId: Number(it?.fileId ?? 0),
                mediaType: it?.type ?? "",
                extension: it?.extension ?? "",
                url: it?.url ?? null,
                slug: it?.slug ?? null,
                thumbnail: it?.thumbnail ?? null,
                title: it?.title ?? null,
                description: it?.description ?? null,
            }))
            : [];
        return ui as ChatMessageUi;
    }

    if (ct === "file") {
        ui.text = c.caption ?? "";
        ui.fileItems = Array.isArray(c.items)
            ? c.items.map((it: any) => ({
                fileId: Number(it?.fileId ?? 0),
                name: it?.name ?? "File",
                size: Number(it?.size ?? 0),
                extension: it?.extension ?? "",
                mimeType: it?.mimeType ?? "",
                url: it?.url ?? null,
                slug: it?.slug ?? null,
            }))
            : [];
        return ui as ChatMessageUi;
    }

    if (ct === "location") {
        ui.location = {
            lat: Number(c.lat ?? 0),
            lng: Number(c.lng ?? 0),
            label: c.label ?? "",
        };
        ui.text = c.label ?? "";
        return ui as ChatMessageUi;
    }

    if (ct === "voice") {
        ui.voice = {
            fileId: Number(c.fileId ?? 0),
            duration: Number(c.duration ?? 0),
            url: c.url ?? null,
            slug: c.slug ?? null,
        };
        ui.text = "";
        return ui as ChatMessageUi;
    }

    ui.type = "text";
    ui.text = "";
    return ui as ChatMessageUi;
}

function canGroupTogether(
    prev: ChatMessageUi | undefined,
    cur: ChatMessageUi | undefined
) {
    if (!prev || !cur) return false;
    if (prev.sender.id !== cur.sender.id) return false;
    if (prev.type === "notify" || cur.type === "notify") return false;
    if (prev.isDeleted || cur.isDeleted) return false;

    const prevDay = dayjs(prev.addedTime).format("YYYY-MM-DD");
    const curDay = dayjs(cur.addedTime).format("YYYY-MM-DD");
    if (prevDay !== curDay) return false;

    const diffMin = Math.abs(dayjs(cur.addedTime).diff(prev.addedTime, "minute"));
    return diffMin < TIME_GAP_MINUTES;
}

export function computeGroupMetaChron(
    messagesChron: ChatMessageUi[],
    currentUserId: number
) {
    const map = new Map<number, GroupMeta>();

    for (let i = 0; i < messagesChron.length; i++) {
        const prev = messagesChron[i - 1];
        const cur = messagesChron[i];
        const next = messagesChron[i + 1];

        const prevSame = canGroupTogether(prev, cur);
        const nextSame = canGroupTogether(cur, next);

        const isGroupStart = !prevSame;
        const isGroupEnd = !nextSame;
        const isMe = cur.sender.id === currentUserId;

        map.set(cur.id, {
            isGroupStart,
            isGroupEnd,
            compactTop: prevSame,
            showAvatar: !isMe && isGroupEnd,
            showTail: isGroupEnd,
            showSenderName: !isMe && isGroupStart,
        });
    }

    return map;
}

export function isUnreadMessage(args: {
    msg: ChatMessageUi;
    currentUserId: number;
    firstUnreadMessageId: number | null | undefined;
    lastReadMessageId: number | null | undefined;
}) {
    const { msg, currentUserId, firstUnreadMessageId, lastReadMessageId } = args;

    if (msg.sender.id === currentUserId) return false;

    if (firstUnreadMessageId != null) {
        return msg.id >= firstUnreadMessageId;
    }

    if (lastReadMessageId != null) {
        return msg.id > lastReadMessageId;
    }

    return false;
}

export function findFirstUnreadIndexChron(
    messagesChron: ChatMessageUi[],
    currentUserId: number,
    firstUnreadMessageId?: number | null,
    lastReadMessageId?: number | null
) {
    for (let i = 0; i < messagesChron.length; i++) {
        const msg = messagesChron[i];
        if (
            isUnreadMessage({
                msg,
                currentUserId,
                firstUnreadMessageId,
                lastReadMessageId,
            })
        ) {
            return i;
        }
    }
    return -1;
}

export function shouldShowTime(prev: ChatMessageUi | undefined, cur: ChatMessageUi) {
    if (!prev) return true;
    if (cur.type === "notify" || prev.type === "notify") return true;

    const prevDay = dayjs(prev.addedTime).format("YYYY-MM-DD");
    const curDay = dayjs(cur.addedTime).format("YYYY-MM-DD");
    if (prevDay !== curDay) return true;

    const diffMin = Math.abs(dayjs(cur.addedTime).diff(prev.addedTime, "minute"));
    return diffMin >= TIME_GAP_MINUTES;
}

export function buildRenderDataNewestFirst(args: {
    messagesChron: ChatMessageUi[];
    firstUnreadIndexChron: number;
    unreadLabel?: string;
}): RenderItem[] {
    const { messagesChron, firstUnreadIndexChron, unreadLabel = "Tin nhắn chưa đọc" } = args;

    const outChron: RenderItem[] = [];

    for (let i = 0; i < messagesChron.length; i++) {
        const prev = messagesChron[i - 1];
        const cur = messagesChron[i];

        if (shouldShowTime(prev, cur)) {
            outChron.push({
                kind: "time_sep",
                key: `time_${cur.id}`,
                label: formatTimeSepLabel(cur.addedTime),
            });
        }

        if (i === firstUnreadIndexChron) {
            outChron.push({
                kind: "unread_sep",
                key: `unread_${cur.id}`,
                label: unreadLabel,
            });
        }

        outChron.push({
            kind: "msg",
            key: `msg_${cur.id}`,
            msg: cur,
        });
    }

    return outChron.reverse();
}