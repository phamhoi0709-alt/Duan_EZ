import * as React from "react";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import { AccountInfo } from "../../../shared/services/storage/types";

type ChatListHeaderState = {
    loading: boolean;
    title: string;
    subtitle: string;
    avatarUri: string | null;
};

function pickName(info: AccountInfo | null) {
    return (info as any)?.fullName || (info as any)?.name || (info as any)?.username || "Người dùng";
}

function pickAvatar(info: AccountInfo | null) {
    return (info as any)?.avatarSlug || (info as any)?.photoUrl || null;
}

function pickPlatformName(inputDomain: any) {
    return inputDomain;
}

export function useChatListHeader(): ChatListHeaderState {
    const [state, setState] = React.useState<ChatListHeaderState>({
        loading: true,
        title: "—",
        subtitle: "—",
        avatarUri: null,
    });

    React.useEffect(() => {
        let alive = true;

        (async () => {
            const session = await getAuthSession();
            if (!alive) return;

            setState({
                loading: false,
                title: pickName(session.accountInfo),
                subtitle: pickPlatformName(session.appDomain.fullName),
                avatarUri: pickAvatar(session.accountInfo),
            });
        })();

        return () => {
            alive = false;
        };
    }, []);

    return state;
}
