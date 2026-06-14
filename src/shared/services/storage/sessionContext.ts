import { getAuthSession } from "./auth.storage";

export type SessionContext = {
    accountId: number;
    userId: number;
};

function toPositiveNumber(value: unknown): number {
    const n = Number(value ?? 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

export async function getSessionContext(): Promise<SessionContext> {
    const session = await getAuthSession();

    const accountId =
        toPositiveNumber(session.accountId) ||
        toPositiveNumber(session.accountInfo?.accountId) ||
        toPositiveNumber(session.appDomain?.id);

    const userId =
        toPositiveNumber(session.appDomain?.userId) ||
        toPositiveNumber(session.accountInfo?.id);

    return { accountId, userId };
}
