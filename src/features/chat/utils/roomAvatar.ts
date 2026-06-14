import { mediaUrl } from "../../../shared/config/media";
import type { ChatRoom, UserResponse } from "../types/chat.types";

function hasText(value?: string | null) {
    return typeof value === "string" && value.trim().length > 0;
}

function normalizeType(type?: string | null) {
    return String(type ?? "").trim().toUpperCase();
}

function getMembers(room: ChatRoom | null | undefined): UserResponse[] {
    return Array.isArray(room?.members) ? room!.members : [];
}

function getSafeMediaUrl(value?: string | null) {
    if (!hasText(value)) return null;
    return mediaUrl(String(value).trim());
}

export function getPrivatePeer(
    room: ChatRoom | null | undefined,
    currentUserId: number
): UserResponse | null {
    const members = getMembers(room);
    if (!members.length) return null;

    const peer =
        members.find((x) => Number(x?.id) !== Number(currentUserId)) ?? members[0] ?? null;

    return peer;
}

export function getRoomAvatarUri(
    room: ChatRoom | null | undefined,
    currentUserId: number
) {
    if (!room) return null;

    const roomType = normalizeType(room.type);
    const roomAvatar = getSafeMediaUrl(room.avatarSlug ?? null);

    if (roomAvatar) return roomAvatar;

    if (roomType === "PRIVATE" || roomType === "DIRECT") {
        const peer = getPrivatePeer(room, currentUserId);
        return getSafeMediaUrl(peer?.avatarSlug ?? null);
    }

    return null;
}