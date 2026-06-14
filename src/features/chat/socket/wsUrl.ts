import { API_BASE_URL } from "../../../shared/config/api";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";

const WS_PATH = "/community/ez-chat";

function toWsBase(httpBase: string) {
    if (httpBase.startsWith("https://")) return httpBase.replace("https://", "wss://");
    if (httpBase.startsWith("http://")) return httpBase.replace("http://", "ws://");
    return httpBase;
}

export async function buildChatWsUrl(): Promise<string | null> {
    const session = await getAuthSession().catch(() => null);
    const token = session?.accessToken ?? null;

    if (!token) return null;

    const wsBase = toWsBase(API_BASE_URL);
    return `${wsBase}${WS_PATH}?token=${encodeURIComponent(token)}`;
}