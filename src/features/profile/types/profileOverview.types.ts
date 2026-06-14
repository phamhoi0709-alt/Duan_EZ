export type AccountSettingsTabKey = "profile" | "notification" | "payment";

export type AccountSettingsTabItem = {
    key: AccountSettingsTabKey;
    label: string;
};

export type AccountSettingsProfile = {
    username?: string | null;
    email?: string | null;
    fullName?: string | null;
    gender?: string | null;
    phoneNumber?: string | null;
    birthday?: string | null;
    description?: string | null;

    nation?: string | null;
    city?: string | null;
    district?: string | null;
    ward?: string | null;
    specificAddress?: string | null;

    avatarSlug?: string | null;
    createdTime?: string | null;
    planType?: string | null;
    accountDomain?: string | null;
    inputDomain?: string | null;
};

export type CurrentPlanInfo = {
    planType?: string | null;
    planCycle?: number | null;
    startTime?: string | null;
    endTime?: string | null;
    autoRenew?: number | boolean | null;
};

export type AccountDetailInfo = {
    totalBioLink?: number | null;
    totalCourse?: number | null;
    totalStudent?: number | null;
    totalAffiliateCampaign?: number | null;
    totalEmailCampaign?: number | null;
    totalAutoMail?: number | null;
    emailRemain?: number | null;
};

export type DashboardOverviewPayload = {
    currentPlanInfo?: CurrentPlanInfo | null;
    accountDetailInfo?: AccountDetailInfo | null;
};

export type DashboardOverviewRes = {
    code: number;
    message: string;
    payload?: DashboardOverviewPayload | null;
};

export type ProfileOverview = {
    id: number;
    accountId: number;
    username: string;
    fullName: string;
    birthday: string | null;
    email: string | null;
    gender: number | null;
    phoneNumber: string | null;
    description: string | null;
    nation: string | null;
    city: string | null;
    district: string | null;
    street: string | null;
    specificAddress: string | null;
    taxCode: string | null;
    avatarSlug: string | null;
    coverSlug: string | null;
    status: number | null;
    planType: string | null;
    domain: string | null;
    registerDomain: string | null;
    createdTime: string | null;
    loginTime: string | null;
    verifyTime: string | null;
    upgradeTime: string | null;
    brandLogoSlug: string | null;
    emailRemain: number | null;
    premium: number | null;
    accountDomain: string | null;
    permission: number | null;
    referralCode: string | null;
};
