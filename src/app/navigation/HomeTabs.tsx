import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "react-native-vector-icons/Ionicons";

import HomeScreen from "../../features/home/screens/HomeScreen";
import BioLinkScreen from "../../features/biolink/screens/BioLinkScreen";
import ChatScreens from "../../features/chat/screens/ChatScreens";
import OrdersScreen from "../../features/orders/screens/OrderScreens";
import RoadmapScreen from "../../features/roadmap/screens/RoadmapScreen";
import { HomeTabParamList } from "./types/RootStackParamList";
import { color } from "../../shared/theme/colors";
import MyTabBar from "./MyTabBar";
import ChatStackNavigator from "./ChatStackNavigator";
import BioLinkStackNavigator from "./BioLinkStackNavigator";
import { useNotificationPermission } from "../../shared/hooks/useNotificationPermission";
const Tab = createBottomTabNavigator<HomeTabParamList>();

function TabIcon(props: { name: string; focused: boolean; size?: number }) {
    const { name, focused, size = 22 } = props;
    return (
        <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
            <Ionicons
                name={name as any}
                size={size}
                color={focused ? color.ACTIVE : color.INACTIVE}
                style={{ textAlign: "center" }}
            />
        </View>
    );
}

function CenterTabButton(props: any) {
    const focused = props?.accessibilityState?.selected === true;

    const bg = focused ? color.ACTIVE : "#FFFFFF";
    const border = focused ? color.ACTIVE : "#E5E7EB";
    const iconColor = focused ? "#FFFFFF" : color.ACTIVE;
    const labelColor = focused ? color.ACTIVE : color.INACTIVE;

    return (
        <TouchableOpacity
            {...props}
            activeOpacity={0.9}
            style={[styles.centerBtnOuter, props.style]}
        >
            <View style={[styles.centerBtn, { backgroundColor: bg, borderColor: border }]}>
                <Ionicons name="grid-outline" size={22} color={iconColor} style={styles.centerIcon} />
            </View>

            <Text style={[styles.centerLabel, { color: labelColor }]}>Khám phá</Text>
        </TouchableOpacity>
    );
}

export default function HomeTabs() {
    useNotificationPermission();

    return (
        <Tab.Navigator
            initialRouteName="Home"
            tabBar={(props) => <MyTabBar {...props} />}
            screenOptions={{ headerShown: false }}
        >
            <Tab.Screen
                name="Chat"
                component={ChatStackNavigator}
                options={{
                    title: "Tin nhắn",
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="chatbubble-outline" focused={focused} />
                    ),
                }}
            />

            <Tab.Screen
                name="Bio"
                component={BioLinkStackNavigator}
                options={{
                    title: "BioLink",
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="person-outline" focused={focused} />
                    ),
                }}
            />

            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    title: "Khám phá",
                    tabBarButton: (props) => <CenterTabButton {...props} />,
                    tabBarIcon: () => null,
                    tabBarLabel: () => null,
                }}
            />

            <Tab.Screen
                name="Orders"
                component={OrdersScreen}
                options={{
                    title: "Đơn hàng",
                    tabBarIcon: ({ focused }) => <TabIcon name="cube-outline" focused={focused} />,
                }}
            />

            <Tab.Screen
                name="Roadmap"
                component={RoadmapScreen}
                options={{
                    title: "CRM",
                    tabBarIcon: ({ focused }) => (
                        <TabIcon name="stats-chart-outline" focused={focused} />
                    ),
                }}
            />
        </Tab.Navigator >
    );
}

const styles = StyleSheet.create({
    iconWrap: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: "center",
        justifyContent: "center",
    },
    iconWrapActive: {
        backgroundColor: "#F3E8FF",
        borderWidth: 1,
        borderColor: "#E9D5FF",
    },

    centerBtnOuter: {
        width: 90,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -18,
    },
    centerBtn: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        elevation: 4,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
    },
    centerIcon: {
        textAlign: "center",
        includeFontPadding: false as any,
    },
    centerLabel: {
        marginTop: 6,
        fontSize: 11,
        fontWeight: "600",
        includeFontPadding: false as any,
        textAlign: "center",
    },
});
