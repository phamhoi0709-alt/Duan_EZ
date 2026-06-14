import type { UserInfo } from "../types";

export type GetEntityByDomainRes = {
    code: number;
    message: string;
    payload: {
        id: number;
        userId: number;
        fullName: string;
        domain: string;
        status: number;
        logoSlug?: string | null;
        logoTextSlug?: string | null;
        logoFullSlug?: string | null;
        bannerSlug?: string | null;
        bannerRegisterSlug?: string | null;
        faviconSlug?: string | null;
        loginMessage?: string | null;
        contactEmail?: string | null;
        contactPhone?: string | null;
        contactZaloLink?: string | null;
        expiredTime?: string | null;
        createdTime?: string | null;
    };
};


export type LoginRes = {
    code: number;
    message: string;
    payload: {
        accessToken: string;
        user: UserInfo;
        refreshToken: string;
    };
};
