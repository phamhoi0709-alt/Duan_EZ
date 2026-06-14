import * as React from "react";
import { Alert } from "react-native";

import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { getAuthSession } from "../../../shared/services/storage/auth.storage";
import { getMyProfile } from "../store/profile.slice";
import type {
    AccountSettingsProfile,
    AccountSettingsTabKey,
    AccountSettingsTabItem,
} from "../types/accountSettings.types";

const TABS: AccountSettingsTabItem[] = [
    { key: "profile", label: "Hồ sơ cá nhân" },
    // { key: "notification", label: "Thông báo" },
    // { key: "payment", label: "Thanh toán" },
];

function pickText(value: unknown) {
    if (value === null || value === undefined) return "-";
    const text = String(value).trim();
    return text ? text : "-";
}

function normalizeGender(value: unknown) {
    if (value === null || value === undefined || value === "") return "-";

    const raw = String(value).trim().toLowerCase();

    if (raw === "1" || raw === "male" || raw === "nam") return "Nam";
    if (raw === "2" || raw === "female" || raw === "nữ" || raw === "nu") {
        return "Nữ";
    }

    return String(value);
}

function formatDateOnly(value?: string | null) {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();

    return `${dd}/${mm}/${yyyy}`;
}

function formatDateTime(value?: string | null) {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    const hh = String(date.getHours()).padStart(2, "0");
    const mi = String(date.getMinutes()).padStart(2, "0");
    const ss = String(date.getSeconds()).padStart(2, "0");

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();

    return `${hh}:${mi}:${ss} ${dd}/${mm}/${yyyy}`;
}

type SessionMeta = {
    inputDomain?: string | null;
    appDomain?: string | null;
    accountInfo?: any;
};

function mapSourcesToProfile(me: any, sessionMeta: SessionMeta): AccountSettingsProfile {
    const info = sessionMeta.accountInfo ?? {};

    return {
        username: me?.username ?? info?.username ?? info?.userName ?? null,
        email: me?.email ?? info?.email ?? null,
        fullName: me?.fullName ?? info?.fullName ?? info?.fullname ?? null,
        gender: normalizeGender(me?.gender ?? info?.genderText ?? info?.gender),
        phoneNumber: me?.phoneNumber ?? info?.phoneNumber ?? info?.phone ?? null,
        birthday: formatDateOnly(me?.birthday ?? info?.birthday),
        description: me?.description ?? info?.description ?? null,

        nation: me?.nation ?? info?.nation ?? null,
        city: me?.city ?? info?.city ?? null,
        district: me?.district ?? info?.district ?? null,
        ward: info?.ward ?? info?.phuong ?? null,
        specificAddress:
            me?.specificAddress ??
            me?.street ??
            info?.specificAddress ??
            info?.street ??
            null,

        avatarSlug: me?.avatarSlug ?? info?.avatarSlug ?? null,
        createdTime: formatDateTime(
            me?.createdTime ?? info?.createdTime ?? info?.createdAt
        ),
        planType: me?.planType ?? info?.planType ?? null,
        accountDomain:
            me?.accountDomain ??
            sessionMeta.appDomain ??
            info?.accountDomain ??
            info?.domain ??
            null,
        inputDomain: sessionMeta.inputDomain ?? null,
    };
}

export function useAccountSettingsScreen() {
    const dispatch = useAppDispatch();

    const me = useAppSelector((s) => s.profile.me);
    const loadingMe = useAppSelector((s) => s.profile.loadingMe);
    const hydrated = useAppSelector((s) => s.profile.hydrated);

    const [loadingSession, setLoadingSession] = React.useState(true);
    const [activeTab, setActiveTab] =
        React.useState<AccountSettingsTabKey>("profile");
    const [sessionMeta, setSessionMeta] = React.useState<SessionMeta>({
        inputDomain: null,
        appDomain: null,
        accountInfo: null,
    });

    const loadProfile = React.useCallback(async () => {
        try {
            setLoadingSession(true);

            const session = await getAuthSession();

            setSessionMeta({
                inputDomain: session?.inputDomain ?? null,
                appDomain:
                    session?.appDomain?.domain ??
                    session?.appDomain?.registerDomain ??
                    session?.appDomain?.name ??
                    null,
                accountInfo: session?.accountInfo ?? null,
            });

            if (!me && (session?.accessToken || session?.refreshToken)) {
                await dispatch(getMyProfile()).unwrap();
            }
        } catch (error: any) {
            Alert.alert(
                "Không thể tải dữ liệu",
                error?.message || "Đã xảy ra lỗi khi tải thông tin tài khoản."
            );
        } finally {
            setLoadingSession(false);
        }
    }, [dispatch, me]);

    React.useEffect(() => {
        void loadProfile();
    }, [loadProfile]);

    const profile = React.useMemo(() => {
        return mapSourcesToProfile(me, sessionMeta);
    }, [me, sessionMeta]);

    const profileRows = React.useMemo(() => {
        return {
            account: [
                { label: "Tên đăng nhập:", value: pickText(profile?.username) },
                { label: "Họ và tên:", value: pickText(profile?.fullName) },
                { label: "Email:", value: pickText(profile?.email) },
                { label: "Mật khẩu:", value: "••••••••••" },
                { label: "Gói hiện tại:", value: pickText(profile?.planType) },
                {
                    label: "Domain tài khoản:",
                    value: pickText(profile?.accountDomain),
                },
                {
                    label: "Domain đã nhập:",
                    value: pickText(profile?.inputDomain),
                },
                {
                    label: "Ngày tạo:",
                    value: pickText(profile?.createdTime),
                },
            ],
            personal: [
                { label: "Họ và tên:", value: pickText(profile?.fullName) },
                { label: "Giới tính:", value: pickText(profile?.gender) },
                {
                    label: "Số điện thoại:",
                    value: pickText(profile?.phoneNumber),
                },
                { label: "Ngày sinh:", value: pickText(profile?.birthday) },
                { label: "Giới thiệu:", value: pickText(profile?.description) },
            ],
            address: [
                { label: "Quốc gia:", value: pickText(profile?.nation) },
                {
                    label: "Tỉnh/thành phố:",
                    value: pickText(profile?.city),
                },
                { label: "Quận/huyện:", value: pickText(profile?.district) },
                { label: "Phường/xã:", value: pickText(profile?.ward) },
                {
                    label: "Địa chỉ cụ thể:",
                    value: pickText(profile?.specificAddress),
                },
            ],
        };
    }, [profile]);

    const loading = loadingSession || (loadingMe && !hydrated && !me);

    return {
        loading,
        tabs: TABS,
        activeTab,
        setActiveTab,
        profile,
        profileRows,
        reload: loadProfile,
    };
}