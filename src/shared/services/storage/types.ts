import { STORAGE_KEYS } from "./keys";

export type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS];

export type SessionUserSnapshot = {
    id: number;
    accountId: number;
    fullName: string;
    email?: string | null;
    phoneNumber?: string | null;
    domain?: string | null;
    accountDomain?: string | null;
    status?: number | null;
    avatarSlug?: string | null;
    permission?: number | null;
    planType?: string | null;
    referralCode?: string | null;
    emailRemain?: number | null;
};

export type AccountInfo = SessionUserSnapshot;