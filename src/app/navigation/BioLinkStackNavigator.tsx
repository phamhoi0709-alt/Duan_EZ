import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import BioLinkScreen from "../../features/biolink/screens/BioLinkScreen";
import BioLinkAnalyticsScreen from "../../features/biolink/screens/BioLinkAnalyticsScreen";
import type { BioLinkStackParamList } from "./types/BioLinkStackParamList";

const Stack = createNativeStackNavigator<BioLinkStackParamList>();

export default function BioLinkStackNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="BioLinkList"
            screenOptions={{ headerShown: false }}
        >
            <Stack.Screen
                name="BioLinkList"
                component={BioLinkScreen}
            />
            <Stack.Screen
                name="BioLinkAnalyticsScreen"
                component={BioLinkAnalyticsScreen}
            />
        </Stack.Navigator>
    );
}