import React from "react";
import {
    StyleSheet,
    View,
    ScrollView,
    StatusBar,
    Platform,
    RefreshControl,
    Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { useHomeHeader } from "../hooks/useHomeHeader";
import { useHomeScreen } from "../hooks/useHomeScreen";
import { SystemEventSlideshow } from "../components/SystemEventSlideshow";
import SectionHeader from "../components/SectionHeader";
import { color } from "../../../shared/theme/colors";
import { gradients } from "../../../shared/theme/gradients";
import { FeaturedHorizontalSection } from "../components/FeaturedHorizontalSection";
import { CourseCard } from "../components/CourseCard";
import { AffiliateCard } from "../components/AffiliateCard";
import { ShopCard } from "../components/ShopCard";
import { CommunityCard } from "../components/CommunityCard";
import { AppointmentCard } from "../components/AppointmentCard";
import ProfileSideSheetContainer from "../../profile/components/ProfileSideSheetContainer";

import type { Affiliate, Appointment, Course, ShopProduct, Community } from "../types/home.types";

const HomeScreen = () => {
    const { title, subtitle, avatarUri } = useHomeHeader();

    const {
        slides,
        featuredCourses,
        affiliateCourses,
        shopProducts,
        communities,
        appointments,
        onPressFeaturedMore,
        onPressAffiliateMore,
        onPressShopMore,
        onPressCommunityMore,
        onPressAppointmentMore,
        onPressCourse,
        refresh,
    } = useHomeScreen();

    const navigation = useNavigation<any>();
    const [refreshing, setRefreshing] = React.useState(false);
    const [profileVisible, setProfileVisible] = React.useState(false);

    const onRefresh = React.useCallback(async () => {
        try {
            setRefreshing(true);
            await Promise.resolve(refresh());
        } finally {
            setRefreshing(false);
        }
    }, [refresh]);

    const handleOpenProfile = React.useCallback(() => {
        setProfileVisible(true);
    }, []);

    const handleCloseProfile = React.useCallback(() => {
        setProfileVisible(false);
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar
                barStyle="light-content"
                translucent={Platform.OS === "android"}
                backgroundColor="transparent"
            />

            <LinearGradient
                colors={gradients.primaryVertical.colors}
                start={gradients.primaryVertical.start}
                end={gradients.primaryVertical.end}
                style={styles.gradientWrap}
            >
                <SafeAreaView edges={["top", "left", "right"]}>
                    <AppHeader
                        title={title}
                        subtitle={subtitle}
                        useGradient={false}
                        avatarUri={avatarUri}
                        leftMode="avatar"
                        onPressLeft={handleOpenProfile}
                        containerStyle={{
                            backgroundColor: "transparent",
                            borderBottomLeftRadius: 0,
                            borderBottomRightRadius: 0,
                        }}
                        rightActions={[
                            {
                                icon: "search-outline",
                                onPress: () => { },
                                accessibilityLabel: "Tìm kiếm",
                            },
                            {
                                icon: "notifications-outline",
                                onPress: () => {
                                    navigation.navigate("Notification");
                                },
                                accessibilityLabel: "Thông báo",
                            },
                        ]}
                    />
                </SafeAreaView>
            </LinearGradient>

            <View style={styles.body}>
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                >
                    <SectionHeader title="Sự kiện của hệ thống" />

                    <View style={styles.sliderWrap}>
                        <SystemEventSlideshow
                            slides={slides}
                            height={180}
                            autoPlayMs={3000}
                            horizontalPadding={0}
                        />
                    </View>

                    <FeaturedHorizontalSection<Course>
                        title="Khóa học nổi bật"
                        actionText="Xem thêm"
                        data={featuredCourses}
                        keyExtractor={(a) => String(a.id)}
                        renderItem={({ item }) => (
                            <CourseCard
                                course={item}
                                onPress={() => onPressCourse(item)}
                            />
                        )}
                        onPressAction={onPressFeaturedMore}
                    />

                    <FeaturedHorizontalSection<Affiliate>
                        title="Chiến dịch affiliate nổi bật"
                        actionText="Xem thêm"
                        data={affiliateCourses}
                        keyExtractor={(a) => String(a.id)}
                        renderItem={({ item }) => <AffiliateCard affiliate={item} />}
                        onPressAction={onPressAffiliateMore}
                    />

                    <FeaturedHorizontalSection<ShopProduct>
                        title="Cửa hàng trực tuyến"
                        actionText="Xem thêm"
                        data={shopProducts}
                        keyExtractor={(p) => String(p.id)}
                        renderItem={({ item }) => <ShopCard product={item} />}
                        onPressAction={onPressShopMore}
                    />

                    <FeaturedHorizontalSection<Community>
                        title="Cộng đồng hệ thống"
                        actionText="Xem thêm"
                        data={communities}
                        keyExtractor={(c) => String(c.id)}
                        renderItem={({ item }) => <CommunityCard community={item} />}
                        onPressAction={onPressCommunityMore}
                    />

                    <FeaturedHorizontalSection<Appointment>
                        title="Lịch đặt hẹn"
                        actionText="Xem thêm"
                        data={appointments}
                        keyExtractor={(a) => String(a.id)}
                        renderItem={({ item }) => (
                            <AppointmentCard
                                appointment={item}
                                onPress={() => {
                                    if (item.linkUrl) {
                                        Linking.openURL(item.linkUrl);
                                    }
                                }}
                            />
                        )}
                        onPressAction={onPressAppointmentMore}
                    />
                </ScrollView>
            </View>

            <ProfileSideSheetContainer
                visible={profileVisible}
                onClose={handleCloseProfile}
                fullName={title}
                subtitle={subtitle}
                avatarUri={avatarUri}
                onPressRoadmap={() => { }}
                onPressCurrentPlanDetail={() => { }}
                onPressAccountDetail={() => {
                    console.log("Open account settings");
                    handleCloseProfile();
                    setTimeout(() => {
                        navigation.navigate("ProfileStack", {
                            screen: "AccountSettings",
                        });
                    }, 120);
                }}
                onPressUpgrade={() => { }}
            />
        </View>
    );
};

export default HomeScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: color.backgroud,
    },

    gradientWrap: {
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        overflow: "hidden",
    },

    body: {
        flex: 1,
        backgroundColor: color.backgroud,
    },

    content: {
        paddingTop: 12,
        paddingHorizontal: 12,
        paddingBottom: 32,
    },

    sliderWrap: {
        marginBottom: 12,
    },
});
