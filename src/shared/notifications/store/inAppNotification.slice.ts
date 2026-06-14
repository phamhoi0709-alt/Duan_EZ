import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { InAppNotificationData } from "../../components/InAppNotification";

interface InAppNotificationState {
    recentNotifications: InAppNotificationData[];
    totalCount: number;
}

const MAX_RECENT_NOTIFICATIONS = 50;

const initialState: InAppNotificationState = {
    recentNotifications: [],
    totalCount: 0,
};

const inAppNotificationSlice = createSlice({
    name: "inAppNotification",
    initialState,
    reducers: {
        addInAppNotification(state, action: PayloadAction<InAppNotificationData>) {
            state.recentNotifications.unshift(action.payload);
            if (state.recentNotifications.length > MAX_RECENT_NOTIFICATIONS) {
                state.recentNotifications = state.recentNotifications.slice(0, MAX_RECENT_NOTIFICATIONS);
            }
            state.totalCount += 1;
        },
        clearInAppNotifications(state) {
            state.recentNotifications = [];
            state.totalCount = 0;
        },
    },
});

export const { addInAppNotification, clearInAppNotifications } = inAppNotificationSlice.actions;
export default inAppNotificationSlice.reducer;
