import { configureStore } from "@reduxjs/toolkit";
import coursesReducer from "../features/home/store/courses.slice";
import affiliateReducer from "../features/home/store/affiliate.slice";
import shopProductsReducer from "../features/home/store/shopProducts.slice";
import communityReducer from "../features/home/store/community.slice";
import chatRoomReducer from "../features/chat/store/chatRoomSlice";
import bioLinkReducer from "../features/biolink/store/biolinkSlice";
import chatMembersReducer from "../features/chat/store/chatMembersSlice";
import notificationReducer from "../features/notifications/store/notification.slice";
import profileReducer from "../features/profile/store/profile.slice";
import slidesReducer from "../features/home/store/slides.slice";
import appointmentsReducer from "../features/home/store/appointments.slice";
import ordersReducer from "../features/orders/store/orders.slice";
import roadmapReducer from "../features/roadmap/store/roadmap.slice";
import inAppNotificationReducer from "../shared/notifications/store/inAppNotification.slice";

export const store = configureStore({
    reducer: {
        courses: coursesReducer,
        affiliate: affiliateReducer,
        shopProducts: shopProductsReducer,
        community: communityReducer,
        chatRoom: chatRoomReducer,
        bioLink: bioLinkReducer,
        slides: slidesReducer,
        appointments: appointmentsReducer,
        chatMembers: chatMembersReducer,
        notification: notificationReducer,
        profile: profileReducer,
        orders: ordersReducer,
        roadmap: roadmapReducer,
        inAppNotification: inAppNotificationReducer,
    },
    middleware: (getDefault) => getDefault({ serializableCheck: false }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
