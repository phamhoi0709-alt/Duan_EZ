import { JSX } from "react";
import {
    NavigationContainer,
    type LinkingOptions,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./types/RootStackParamList";
import LoginScreen from "../../features/auth/screens/LoginScreen";
import DomainInput from "../../features/auth/screens/DomainInputScreen";
import BootScreen from "../screens/BootScreen";
import HomeTabs from "./HomeTabs";
import { getStateFromPath } from "@react-navigation/native";
import { navigationRef } from "./navigationRef";
import NotificationScreen from "../../features/notifications/screens/NotificationScreen";
import NotificationDetailScreen from "../../features/notifications/screens/NotificationDetailScreen";
import ProfileStackNavigator from "./ProfileStackNavigator";
import CourseListScreen from "../../features/orders/screens/CourseListScreen";
import CourseDetailScreen from "../../features/orders/screens/CourseDetailScreen";
import BookingListScreen from "../../features/orders/screens/BookingListScreen";
import ShopProductListScreen from "../../features/orders/screens/ShopProductListScreen";
import CommunityListScreen from "../../features/orders/screens/CommunityListScreen";
import AffiliateListScreen from "../../features/orders/screens/AffiliateListScreen";
import ContactDetailScreen from "../../features/roadmap/screens/ContactDetailScreen";
import TagDetailScreen from "../../features/roadmap/screens/TagDetailScreen";
import TagEmailScreen from "../../features/roadmap/screens/TagEmailScreen";
import AddNoteScreen from "../../features/chat/screens/AddNoteScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
    prefixes: ["ezsharing://"],
    config: {
        screens: {
            Boot: "boot",
            Login: "login",
            DomainInput: "domain",
            HomeTabs: {
                screens: {
                    Chat: {
                        path: "chat",
                        screens: {
                            ChatList: "",
                            ChatPageScreens: {
                                path: "room/:roomId",
                                parse: {
                                    roomId: (value: string) => Number(value),
                                    mid: (value: string) => Number(value),
                                },
                            },
                        },
                    },
                    Bio: "bio",
                    Home: "home",
                    Orders: "orders",
                    Roadmap: "roadmap",
                },
            },
            AddNote: "note/add",
            Notification: "notification",
            NotificationDetail: {
                path: "notification/detail",
                parse: {
                    notificationId: (value: string) => Number(value),
                },
            },
        },
    },
};



export type DomainInputScreenProps = NativeStackScreenProps<
    RootStackParamList,
    "DomainInput"
>;
export type LoginScreenProps = NativeStackScreenProps<
    RootStackParamList,
    "Login"
>;
export type HomeScreenProps = NativeStackScreenProps<
    RootStackParamList,
    "HomeTabs"
>;
export type BootScreenProps = NativeStackScreenProps<
    RootStackParamList,
    "Boot"
>;

export type NotificationScreenProps = NativeStackScreenProps<
    RootStackParamList,
    "Notification"
>;

export default function AppNavigator(): JSX.Element {
    return (
        <NavigationContainer ref={navigationRef} linking={linking}>
            <Stack.Navigator
                initialRouteName="Boot"
                screenOptions={{ headerShown: true }}
            >
                    <Stack.Screen
                        name="Boot"
                        component={BootScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="Login"
                        component={LoginScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="DomainInput"
                        component={DomainInput}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="HomeTabs"
                        component={HomeTabs}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="Notification"
                        component={NotificationScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="NotificationDetail"
                        component={NotificationDetailScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="ProfileStack"
                        component={ProfileStackNavigator}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="CourseList"
                        component={CourseListScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="CourseDetail"
                        component={CourseDetailScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="BookingList"
                        component={BookingListScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="ShopProductList"
                        component={ShopProductListScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="CommunityList"
                        component={CommunityListScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="AffiliateList"
                        component={AffiliateListScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="ContactDetail"
                        component={ContactDetailScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="TagDetail"
                        component={TagDetailScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="TagEmail"
                        component={TagEmailScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="AddNote"
                        component={AddNoteScreen}
                        options={{ headerShown: false }}
                    />
                </Stack.Navigator>
        </NavigationContainer>
    );
}
