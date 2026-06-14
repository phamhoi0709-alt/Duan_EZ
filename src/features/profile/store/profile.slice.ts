import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { fetchMyProfileByToken } from "../api/profileApi";
import type { ProfileOverview } from "../types/profileOverview.types";
import { setAccountInfo } from "../../../shared/services/storage/auth.storage";

export type ProfileState = {
    me: ProfileOverview | null;
    loadingMe: boolean;
    error: string | null;
    hydrated: boolean;
};

const initialState: ProfileState = {
    me: null,
    loadingMe: false,
    error: null,
    hydrated: false,
};

function toAccountInfo(profile: ProfileOverview) {
    return {
        id: profile.id,
        accountId: profile.accountId,
        fullName: profile.fullName,
        email: profile.email,
        phoneNumber: profile.phoneNumber,
        domain: profile.domain,
        accountDomain: profile.accountDomain,
        status: profile.status,
        avatarSlug: profile.avatarSlug,
        permission: profile.permission,
        planType: profile.planType,
        referralCode: profile.referralCode,
        emailRemain: profile.emailRemain,
    };
}

export const getMyProfile = createAsyncThunk(
    "profile/getMyProfile",
    async (_, { rejectWithValue }) => {
        try {
            const profile = await fetchMyProfileByToken();
            await setAccountInfo(toAccountInfo(profile));
            return profile;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message ||
                error?.message ||
                "Không thể lấy thông tin người dùng"
            );
        }
    }
);

const profileSlice = createSlice({
    name: "profile",
    initialState,
    reducers: {
        setProfileLocal(state, action: PayloadAction<ProfileOverview | null>) {
            state.me = action.payload;
            state.hydrated = true;
        },
        clearProfileState(state) {
            state.me = null;
            state.loadingMe = false;
            state.error = null;
            state.hydrated = true;
        },
        patchProfileLocal(
            state,
            action: PayloadAction<Partial<ProfileOverview>>
        ) {
            if (!state.me) return;
            state.me = {
                ...state.me,
                ...action.payload,
            };
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getMyProfile.pending, (state) => {
                state.loadingMe = true;
                state.error = null;
            })
            .addCase(getMyProfile.fulfilled, (state, action) => {
                state.loadingMe = false;
                state.me = action.payload;
                state.hydrated = true;
                state.error = null;
            })
            .addCase(getMyProfile.rejected, (state, action) => {
                state.loadingMe = false;
                state.me = null;
                state.hydrated = true;
                state.error = String(action.payload || "Lỗi tải profile");
            });
    },
});

export const { setProfileLocal, clearProfileState, patchProfileLocal } =
    profileSlice.actions;

export default profileSlice.reducer;