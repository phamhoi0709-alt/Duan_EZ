import type { RootState } from "../../../store";

function getRoomsArray(data: any) {
    if (!data) return [];
    return data.items ?? data.data ?? data.payload ?? [];
}

export const selectTotalChatUnread = (s: RootState) => {
    const rooms = getRoomsArray(s.chatRoom.data);
    let sum = 0;
    for (const r of rooms) sum += Math.max(0, Number(r?.unreadCount ?? 0));
    return sum;
};
