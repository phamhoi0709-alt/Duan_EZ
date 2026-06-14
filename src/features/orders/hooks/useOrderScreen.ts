import React from "react";
import { useNavigation } from "@react-navigation/native";
import { useAppSelector } from "../../../store/hooks";

export interface MenuItem {
    icon: string;
    label: string;
    badge?: number;
    badgeLoading?: boolean;
    onPress: () => void;
}

export interface MenuSection {
    title: string;
    items: MenuItem[];
}

export function useOrderScreen() {
    const navigation = useNavigation<any>();

    const appointments = useAppSelector((s) => s.appointments);
    const shopProducts = useAppSelector((s) => s.shopProducts);
    const community = useAppSelector((s) => s.community);
    const affiliate = useAppSelector((s) => s.affiliate);

    const appointmentsCount = appointments.data?.totalItems ?? 0;
    const shopProductsCount = shopProducts.data?.totalCount ?? 0;
    const communityCount = community.data?.totalCount ?? 0;
    const affiliateCount = affiliate.data?.totalCount ?? 0;
    const coursesCount = 2;

    const sections: MenuSection[] = React.useMemo(() => [
        {
            title: "Danh sách sản phẩm của bạn:",
            items: [
                {
                    icon: "book-outline",
                    label: "Khoá học",
                    badge: coursesCount,
                    onPress: () => navigation.navigate("CourseList"),
                },
                {
                    icon: "calendar-outline",
                    label: "Đặt lịch",
                    badge: appointmentsCount > 0 ? appointmentsCount : undefined,
                    onPress: () => navigation.navigate("BookingList"),
                },
                {
                    icon: "storefront-outline",
                    label: "Cửa hàng trực tuyến",
                    badge: shopProductsCount > 0 ? shopProductsCount : undefined,
                    onPress: () => navigation.navigate("ShopProductList"),
                },
                {
                    icon: "people-outline",
                    label: "Cộng đồng",
                    badge: communityCount > 0 ? communityCount : undefined,
                    onPress: () => navigation.navigate("CommunityList"),
                },
                {
                    icon: "git-network-outline",
                    label: "Affiliate",
                    badge: affiliateCount > 0 ? affiliateCount : undefined,
                    onPress: () => navigation.navigate("AffiliateList"),
                },
            ],
        },
        {
            title: "Báo cáo doanh thu:",
            items: [
                {
                    icon: "pulse-outline",
                    label: "Lịch sử đơn hàng",
                    onPress: () =>
                        navigation.navigate("ProfileStack", {
                            screen: "MyOrders",
                        }),
                },
            ],
        },
    ], [navigation, appointmentsCount, shopProductsCount, communityCount, affiliateCount]);

    return {
        sections,
        appointmentsCount,
        shopProductsCount,
        communityCount,
        coursesCount,
        affiliateCount,
    };
}
