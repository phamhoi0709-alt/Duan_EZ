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