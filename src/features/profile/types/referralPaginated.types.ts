export type ReferralMember = {
    userId: number;
    userName: string;
    userEmail: string | null;
    userPhone: string | null;
    createdTime: string | null;
    forumJoins: any[];
};

export type ReferralPaginatedBody = {
    page: number;
    pageSize: number;
    orderBy?: string;
    orderDir?: "ASC" | "DESC";
    filterCriterias?: any[];
};

export type ReferralPaginatedPayload = {
    page: number;
    pageSize: number;
    totalCount: number;
    list: ReferralMember[];
};

export type ReferralState = {
    referralCode: string;
    appDomain: string;
    referralLink: string;

    page: number;
    pageSize: number;
    totalCount: number;

    totalRevenue: number;
    members: ReferralMember[];

    loading: boolean;
    loadingMore: boolean;
    refreshing: boolean;
};
