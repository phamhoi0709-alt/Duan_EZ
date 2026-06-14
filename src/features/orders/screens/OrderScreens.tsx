import React from "react";
import {
  View,
  ScrollView,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useAppDispatch } from "../../../store/hooks";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import ProfileSideSheetContainer from "../../profile/components/ProfileSideSheetContainer";

import { useHomeHeader } from "../../home/hooks/useHomeHeader";
import { useOrderScreen } from "../hooks/useOrderScreen";

import { color } from "../../../shared/theme/colors";
import { gradients } from "../../../shared/theme/gradients";
import { MenuGroup } from "../components/MenuGroup";
import { getAppointments } from "../../home/store/appointments.slice";
import { getShopProducts } from "../../home/store/shopProducts.slice";
import { getCommunity } from "../../home/store/community.slice";
import { getPublicAffiliate } from "../../home/store/affiliate.slice";
import { getSessionContext } from "../../../shared/services/storage/sessionContext";

const OrderScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();

  const { title, subtitle, avatarUri } = useHomeHeader();
  const { sections } = useOrderScreen();

  const [refreshing, setRefreshing] = React.useState(false);
  const [profileVisible, setProfileVisible] = React.useState(false);

  const loadDashboardData = React.useCallback(async () => {
    const { accountId, userId } = await getSessionContext();

    const requests: Array<Promise<unknown>> = [];

    if (userId > 0) {
      requests.push(dispatch(getAppointments({ page: 1, pageSize: 10, userId })));
      requests.push(dispatch(getShopProducts({ page: 1, pageSize: 10, userId })));
      requests.push(
        dispatch(
          getPublicAffiliate({
            page: 1,
            pageSize: 10,
            orderBy: "created_time",
            orderDir: "desc",
            filterCriterias: [
              { criteria: "campaign.user_id", value: userId, type: 2, method: 2 },
              { criteria: "campaign.status", value: 1, type: 2, method: 2 },
            ],
          })
        )
      );
    }

    if (accountId > 0) {
      requests.push(dispatch(getCommunity({ accountId, page: 1, pageSize: 10 })));
    }

    await Promise.all(requests);
  }, [dispatch]);

  React.useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await loadDashboardData();
    } finally {
      setRefreshing(false);
    }
  }, [loadDashboardData]);

  const handleOpenProfile = React.useCallback(() => {
    setProfileVisible(true);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      <LinearGradient
        colors={gradients.primaryVertical.colors}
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

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {sections.map((s) => (
          <MenuGroup key={s.title} section={s} />
        ))}
      </ScrollView>

      <ProfileSideSheetContainer
        visible={profileVisible}
        onClose={() => setProfileVisible(false)}
        fullName={title}
        subtitle={subtitle}
        avatarUri={avatarUri}
      />
    </View>
  );
};

export default OrderScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.backgroud },

  gradientWrap: {
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
});
