import * as React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ChatStackParamList } from "./types/ChatStackParamList";
import ChatScreens from "../../features/chat/screens/ChatScreens";
import ChatPageScreens from "../../features/chat/screens/ChatPageScreens";
import ChatUserProfile from "../../features/chat/screens/ChatUserProfile";
import ChatSearchScreens from "../../features/chat/screens/ChatSearchScreens";
import SearchMembersScreen from "../../features/chat/screens/SearchMembersScreen";
import ChatRoomResourcesScreen from "../../features/chat/screens/ChatRoomResourcesScreen";
import PrivateComposeScreen from "../../features/chat/screens/PrivateComposeScreen";
import CreateGroupScreen from "../../features/chat/screens/CreateGroupScreen";
import AddNoteScreen from "../../features/chat/screens/AddNoteScreen";

const Stack = createNativeStackNavigator<ChatStackParamList>();

export default function ChatStackNavigator() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="ChatList" component={ChatScreens} />
            <Stack.Screen name="ChatPageScreens" component={ChatPageScreens} />
            <Stack.Screen name="ChatUserProfile" component={ChatUserProfile} />
            <Stack.Screen name="ChatSearchScreens" component={ChatSearchScreens} />
            <Stack.Screen name="SearchMembersScreen" component={SearchMembersScreen} />
            <Stack.Screen name="ChatRoomResourcesScreen" component={ChatRoomResourcesScreen} />
            <Stack.Screen name="PrivateCompose" component={PrivateComposeScreen} />
            <Stack.Screen name="CreateGroup" component={CreateGroupScreen} />
            <Stack.Screen name="AddNote" component={AddNoteScreen} />
        </Stack.Navigator>
    );
}


