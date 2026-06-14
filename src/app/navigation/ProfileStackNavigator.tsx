import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AccountSettingsScreen from "../../features/profile/screens/AccountSettingsScreen";
import type { ProfileStackParamList } from "./types/ProfileStackParamList";
import ReferralListScreen from "../../features/profile/screens/ReferralListScreen";
import PersonalAffiliateTransactionLogScreen from "../../features/profile/screens/PersonalAffiliateTransactionLogScreen";
import MyOrdersScreen from "../../features/profile/screens/MyOrdersScreen";

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStackNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="AccountSettings"
            screenOptions={{ headerShown: false }}
        >
            <Stack.Screen
                name="AccountSettings"
                component={AccountSettingsScreen}
            />
            <Stack.Screen
                name="ReferralList"
                component={ReferralListScreen}
            />
            <Stack.Screen
                name="PersonalAffiliateTransactionLog"
                component={PersonalAffiliateTransactionLogScreen}
            />
            <Stack.Screen
                name="MyOrders"
                component={MyOrdersScreen}
            />
        </Stack.Navigator>
    );
}