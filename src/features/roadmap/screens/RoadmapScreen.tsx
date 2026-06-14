import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import ActivityHistoryScreen from '../components/ActivityHistoryScreen'
import UserListScreen from '../components/UserListScreen'
import ScheduleScreen from '../components/ScheduleScreen'
import { useNavigation } from '@react-navigation/native'
import AppHeader from '../../../shared/components/ui/Header/AppHeader'
import { useHomeHeader } from '../../home/hooks/useHomeHeader'
import LinearGradient from 'react-native-linear-gradient'
import { gradients } from '../../../shared/theme/gradients'
import { color } from '../../../shared/theme/colors'
import TagScreen from '../components/TagScreen'
import ProfileSideSheetContainer from '../../profile/components/ProfileSideSheetContainer'

type Tab = 'activity' | 'users' | 'schedule' | 'tag'

const RoadmapScreen = () => {
  const navigation = useNavigation<any>()

  const [activeTab, setActiveTab] = useState<Tab>('activity')
  const [profileVisible, setProfileVisible] = useState(false)

  const { title, subtitle, avatarUri } = useHomeHeader()

  const tabs: { key: Tab; label: string }[] = [
    { key: 'activity', label: 'Lịch sử hoạt động' },
    { key: 'users', label: 'Danh sách người dùng' },
    // { key: 'schedule', label: 'Lịch trình' },
    { key: 'tag', label: 'Thẻ tag' },
  ]

  const handleOpenProfile = () => setProfileVisible(true)
  const handleCloseProfile = () => setProfileVisible(false)

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      {/* HEADER + TAB */}
      <LinearGradient
        colors={gradients.primaryVertical.colors}
        style={styles.gradientWrap}
      >
        <SafeAreaView edges={['top', 'left', 'right']}>
          <AppHeader
            title={title}
            subtitle={subtitle}
            useGradient={false}
            avatarUri={avatarUri}
            leftMode="avatar"
            onPressLeft={handleOpenProfile}
            containerStyle={{
              backgroundColor: 'transparent',
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
            }}
            rightActions={[
              {
                icon: 'search-outline',
                onPress: () => {},
                accessibilityLabel: 'Tìm kiếm',
              },
              {
                icon: 'notifications-outline',
                onPress: () => navigation.navigate('Notification'),
                accessibilityLabel: 'Thông báo',
              },
            ]}
          />

          {/* TAB */}
          <ScrollView
  horizontal
  showsHorizontalScrollIndicator={false}
  contentContainerStyle={styles.tabContainer}
>
  {tabs.map((tab) => {
    const isActive = activeTab === tab.key

    return (
      <TouchableOpacity
        key={tab.key}
        onPress={() => setActiveTab(tab.key)}
        style={styles.tabItem}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.tabText,
            isActive && styles.activeText,
          ]}
        >
          {tab.label}
        </Text>

        {isActive && <View style={styles.indicator} />}
      </TouchableOpacity>
    )
  })}
</ScrollView>
        </SafeAreaView>
      </LinearGradient>

      {/* CONTENT */}
      <View style={styles.content}>
        {activeTab === 'activity' && <ActivityHistoryScreen />}
        {activeTab === 'users' && <UserListScreen />}
        {activeTab === 'schedule' && <ScheduleScreen />}
        {activeTab === 'tag' && <TagScreen />}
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
  )
}

export default RoadmapScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.backgroud,
  },

  gradientWrap: {
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    paddingBottom: 8,
  },

  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 8,
  },

  tabItem: {
    marginRight: 24,
    paddingBottom: 4,
  },

  tabText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
  },

  activeText: {
    color: '#fff',
    fontWeight: '600',
  },

  indicator: {
    marginTop: 6,
    height: 3,
    width: '100%',
    borderRadius: 2,
    backgroundColor: '#fff',
  },

  content: {
    flex: 1,
  },
})