import * as React from "react";
import { InteractionManager, Linking } from "react-native";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import type { Affiliate, Appointment, Course, SlideItem, ShopProduct, Community } from "../types/home.types";
import { getPublicCourses } from "../store/courses.slice";
import { getPublicAffiliate } from "../store/affiliate.slice";
import { getPublicSlides } from "../store/slides.slice";
import { getShopProducts } from "../store/shopProducts.slice";
import { getCommunity } from "../store/community.slice";
import { getAppointments } from "../store/appointments.slice";
import { getSessionContext, type SessionContext } from "../../../shared/services/storage/sessionContext";

const WEB_URLS = {
    courses: "https://account.ezsharing.vn/academy/courses-created",
    affiliate: "https://account.ezsharing.vn/affiliate/campaigns",
    shop: "https://account.ezsharing.vn/shop/products",
    community: "https://account.ezsharing.vn/community/communities",
    appointment: "https://account.ezsharing.vn/appointment/over-view",
};

export function useHomeScreen() {
    const dispatch = useAppDispatch();
    const [sessionContext, setSessionContext] = React.useState<SessionContext | null>(null);

    const {
        data: courseData,
        loading: courseLoading,
        error: courseError,
    } = useAppSelector((s) => s.courses);

    const {
        data: affiliateData,
        loading: affiliateLoading,
        error: affiliateError,
    } = useAppSelector((s) => s.affiliate);

    const {
        data: slideData,
        loading: slidesLoading,
        error: slidesError,
    } = useAppSelector((s) => s.slides);

    const {
        data: shopProductsData,
        loading: shopProductsLoading,
        error: shopProductsError,
    } = useAppSelector((s) => s.shopProducts);

    const {
        data: communityData,
        loading: communityLoading,
        error: communityError,
    } = useAppSelector((s) => s.community);

    const {
        data: appointmentsData,
        loading: appointmentsLoading,
        error: appointmentsError,
    } = useAppSelector((s) => s.appointments);

    const featuredCourses: Course[] = courseData?.list ?? [];
    const affiliateCourses: Affiliate[] = affiliateData?.list ?? [];
    const slides: SlideItem[] = slideData ?? [];
    const shopProducts: ShopProduct[] = shopProductsData?.list ?? [];
    const communities: Community[] = communityData?.list ?? [];
    const appointments: Appointment[] = appointmentsData?.list ?? [];

    React.useEffect(() => {
        let alive = true;

        getSessionContext()
            .then((ctx) => {
                if (alive) setSessionContext(ctx);
            })
            .catch(() => {
                if (alive) setSessionContext({ accountId: 0, userId: 0 });
            });

        return () => {
            alive = false;
        };
    }, []);

    const fetchAll = React.useCallback((options?: { deferSecondary?: boolean }) => {
        if (!sessionContext) return Promise.resolve();

        const { accountId, userId } = sessionContext;
        const deferSecondary = options?.deferSecondary ?? false;
        const ownerFilter = userId > 0
            ? [{ criteria: "course.user_id", value: userId, type: 2, method: 2 }]
            : [];
        const campaignOwnerFilter = userId > 0
            ? [{ criteria: "campaign.user_id", value: userId, type: 2, method: 2 }]
            : [];

        const primaryRequests: Array<Promise<unknown>> = [];

        primaryRequests.push(dispatch(getPublicSlides()));
        primaryRequests.push(dispatch(
            getPublicCourses({
                courseCategoryIdList: [],
                page: 1,
                pageSize: 10,
                orderBy: "total_students",
                orderDir: "desc",
                filterCriterias: ownerFilter,
            })
        ));

        const runSecondaryRequests = () => {
            const secondaryRequests: Array<Promise<unknown>> = [];

            secondaryRequests.push(dispatch(
                getPublicAffiliate({
                    page: 1,
                    pageSize: 10,
                    orderBy: "created_time",
                    orderDir: "desc",
                    filterCriterias: [
                        ...campaignOwnerFilter,
                        { criteria: "campaign.status", value: 1, type: 2, method: 2 },
                    ],
                })
            ));

            if (userId > 0) {
                secondaryRequests.push(dispatch(getShopProducts({ page: 1, pageSize: 10, userId })));
                secondaryRequests.push(dispatch(getAppointments({ page: 1, pageSize: 50, userId })));
            }

            if (accountId > 0) {
                secondaryRequests.push(dispatch(getCommunity({ accountId, page: 1, pageSize: 9 })));
            }

            return Promise.all(secondaryRequests);
        };

        if (deferSecondary) {
            InteractionManager.runAfterInteractions(() => {
                void runSecondaryRequests();
            });

            return Promise.all(primaryRequests).then(() => undefined);
        }

        return Promise.all([...primaryRequests, runSecondaryRequests()]).then(() => undefined);
    }, [dispatch, sessionContext]);

    React.useEffect(() => {
        void fetchAll({ deferSecondary: true });
    }, [fetchAll]);

    const openWebUrl = React.useCallback((url: string) => {
        void Linking.openURL(url);
    }, []);

    const onPressCourse = React.useCallback((course: Course) => {
        openWebUrl(`https://account.ezsharing.vn/academy/course?courseId=${course.id}`);
    }, [openWebUrl]);

    const onPressFeaturedMore = React.useCallback(() => {
        openWebUrl(WEB_URLS.courses);
    }, [openWebUrl]);
    const onPressAffiliateMore = React.useCallback(() => {
        openWebUrl(WEB_URLS.affiliate);
    }, [openWebUrl]);
    const onPressShopMore = React.useCallback(() => {
        openWebUrl(WEB_URLS.shop);
    }, [openWebUrl]);
    const onPressCommunityMore = React.useCallback(() => {
        openWebUrl(WEB_URLS.community);
    }, [openWebUrl]);
    const onPressAppointmentMore = React.useCallback(() => {
        openWebUrl(WEB_URLS.appointment);
    }, [openWebUrl]);

    const refresh = React.useCallback(() => {
        return fetchAll();
    }, [fetchAll]);

    return {
        slides,
        featuredCourses,
        affiliateCourses,
        shopProducts,
        communities,
        appointments,

        loading: courseLoading || affiliateLoading || slidesLoading || shopProductsLoading || communityLoading || appointmentsLoading,
        error: courseError || affiliateError || slidesError || shopProductsError || communityError || appointmentsError,

        courseLoading,
        affiliateLoading,
        slidesLoading,
        shopProductsLoading,
        communityLoading,
        appointmentsLoading,

        courseError,
        affiliateError,
        slidesError,
        shopProductsError,
        communityError,
        appointmentsError,

        onPressCourse,
        onPressFeaturedMore,
        onPressAffiliateMore,
        onPressShopMore,
        onPressCommunityMore,
        onPressAppointmentMore,
        refresh,
    };
}
