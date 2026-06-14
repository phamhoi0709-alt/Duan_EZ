export type ChatRoomResourceType =
    | "all"
    | "file"
    | "link"
    | "location"
    | "media"
    | "media_image";

export type ChatRoomResourceItem = {
    id: number;
    chatRoomId: number;
    messageId: number;
    senderId: number;
    resourceType: string;
    itemIndex: number;
    name: string | null;
    fileId: number | null;
    url: string | null;
    slug: string | null;
    domain: string | null;
    title: string | null;
    description: string | null;
    thumbnail: string | null;

    extension: string | null;
    mimeType: string | null;
    size: number | null;

    lat: number | null;
    lng: number | null;
    label: string | null;

    caption: string | null;
    addedTime: string | null;
};