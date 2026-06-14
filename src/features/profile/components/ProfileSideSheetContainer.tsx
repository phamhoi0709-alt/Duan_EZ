import * as React from "react";
import { Linking } from "react-native";

import ProfileSideSheet, {
    type ProfileShortcutItem,
} from "../../../shared/components/ui/ProfileSideSheet";
import { useProfileSideSheet } from "../hooks/useProfileSideSheet";
import { navigationRef } from "../../../app/navigation/navigationRef";

const PLAN_UPGRADE_URL =
    "https://account.ezsharing.vn/account/account-setting?type=premium";

type Props = {
    visible: boolean;
    onClose: () => void;

    fullName?: string;
    subtitle?: string;
    avatarUri?: string | null;

    shortcutItems?: ProfileShortcutItem[];

    onPressRoadmap?: () => void;
    onPressCurrentPlanDetail?: () => void;
    onPressAccountDetail?: () => void;
    onPressUpgrade?: () => void;
};

export default function ProfileSideSheetContainer(props: Props) {
    const {
        overview,
        loadingOverview,
        loggingOut,
        handleLogout,
        shortcutItems: defaultShortcutItems,
    } = useProfileSideSheet(props.visible, props.onClose);

    const handleOpenAccountSettings = React.useCallback(() => {
        props.onClose();

        setTimeout(() => {
            navigationRef.navigate("ProfileStack");
        }, 120);
    }, [props.onClose]);
    const handleOnPressReferralList = React.useCallback(() => {
        props.onClose();

        setTimeout(() => {
            navigationRef.navigate("ProfileStack", {
                screen: "ReferralList",
            });
        }, 120);
    }, [props.onClose]);

    const handleOnPressUpgrade = React.useCallback(() => {
        props.onClose();

        setTimeout(() => {
            Linking.openURL(PLAN_UPGRADE_URL);
        }, 120);
    }, [props.onClose]);

    const handleOnPressPersonalAffiliateTransactionLog = React.useCallback(() => {
        props.onClose();
        setTimeout(() => {
            navigationRef.navigate("ProfileStack", {
                screen: "PersonalAffiliateTransactionLog",
            });
        }, 120);
    }, [props.onClose]);

    return (
        <ProfileSideSheet
            visible={props.visible}
            onClose={props.onClose}
            fullName={props.fullName}
            subtitle={props.subtitle}
            avatarUri={props.avatarUri}
            shortcutItems={props.shortcutItems ?? defaultShortcutItems}
            loadingOverview={loadingOverview}
            loggingOut={loggingOut}
            currentPlanInfo={overview?.currentPlanInfo}
            accountDetailInfo={overview?.accountDetailInfo}
            onPressRoadmap={props.onPressRoadmap}
            onPressCurrentPlanDetail={props.onPressCurrentPlanDetail}
            onPressAccountDetail={
                props.onPressAccountDetail ?? handleOpenAccountSettings
            }
            onPressInvite={handleOnPressReferralList}
            onPressUpgrade={handleOnPressUpgrade}
            onPressLogout={handleLogout}
        />
    );
}
