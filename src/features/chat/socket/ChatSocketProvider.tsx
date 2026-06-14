import * as React from "react";
import { AppState } from "react-native";
import { buildChatWsUrl } from "./wsUrl";
import { chatSocket } from "./chatSocket";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import { ChatRoomsRealtimeBridge } from "./ChatRoomsRealtimeBridge";

type ChatSocketCtxValue = {
    status: number;
    currentUserId: number;
    send: (event: any) => boolean;
    subscribe: (fn: (evt: any) => void) => () => void;
    reconnect: () => Promise<void>;
};

const ChatSocketContext = React.createContext<ChatSocketCtxValue | null>(null);

export function useChatSocket() {
    const ctx = React.useContext(ChatSocketContext);
    if (!ctx) throw new Error("useChatSocket must be used within ChatSocketProvider");
    return ctx;
}

export function ChatSocketProvider({ children }: { children: React.ReactNode }) {
    const [status, setStatus] = React.useState<number>(chatSocket.status);
    const [currentUserId, setCurrentUserId] = React.useState(0);

    const lastAccessTokenRef = React.useRef<string | null>(null);
    const bootingRef = React.useRef(false);

    React.useEffect(() => {
        const unsub = chatSocket.subscribeStatus((s) => setStatus(s));
        return unsub;
    }, []);

    const boot = React.useCallback(async () => {
        if (bootingRef.current) return;
        bootingRef.current = true;

        try {
            const session = await getAuthSession().catch(() => null);
            const accessToken = session?.accessToken ?? null;

            if (!accessToken) {
                lastAccessTokenRef.current = null;
                setCurrentUserId(0);
                chatSocket.disconnect();
                return;
            }

            setCurrentUserId(Number(session?.accountInfo?.id ?? 0));

            const tokenChanged = accessToken !== lastAccessTokenRef.current;
            const notOpen = chatSocket.status !== WebSocket.OPEN;

            if (!tokenChanged && !notOpen) return;

            lastAccessTokenRef.current = accessToken;

            const url = await buildChatWsUrl();
            if (!url) {
                chatSocket.disconnect();
                return;
            }
            await chatSocket.connect(url);
        } catch {
            // ignore
        } finally {
            bootingRef.current = false;
        }
    }, []);

    // boot khi mount
    React.useEffect(() => {
        let alive = true;

        (async () => {
            if (!alive) return;
            await boot();
        })();

        const sub = AppState.addEventListener("change", (s) => {
            if (s === "active") boot();
            else chatSocket.disconnect();
        });

        const poll = setInterval(() => {
            const appIsActive = AppState.currentState === "active";
            if (!appIsActive) return;
            if (chatSocket.status !== WebSocket.OPEN) boot();
        }, 1500);

        return () => {
            alive = false;
            sub.remove();
            clearInterval(poll);
            chatSocket.disconnect();
        };
    }, [boot]);

    const subscribe = React.useCallback((fn: (evt: any) => void) => chatSocket.subscribe(fn), []);
    const send = React.useCallback((event: any) => chatSocket.send(event), []);

    const value = React.useMemo<ChatSocketCtxValue>(() => {
        return {
            status,
            currentUserId,
            send,
            subscribe,
            reconnect: boot,
        };
    }, [status, currentUserId, send, subscribe, boot]);

    return (
        <ChatSocketContext.Provider value={value}>
            <ChatRoomsRealtimeBridge subscribe={value.subscribe} currentUserId={value.currentUserId} />
            {children}
        </ChatSocketContext.Provider>
    );
}
