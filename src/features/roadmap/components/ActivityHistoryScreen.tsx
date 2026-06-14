import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { color } from '../../../shared/theme/colors';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { getActivityHistory } from '../store/roadmap.slice';
import { fetchBlockDetails } from '../api/contactApi';
import type { ActivityItem, SectionData, ActivityHistoryItem } from '../types/roadmap.types';

const ACTION_COLORS: Record<string, string> = {
  Canvas: '#E8F4FF',
  'học it': '#E8F9F0',
};

function getActionColor(action: string): string {
  for (const key in ACTION_COLORS) {
    if (action.toLowerCase().includes(key.toLowerCase())) return ACTION_COLORS[key];
  }
  return '#EEF0FF';
}

function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const d = new Date(dateStr.replace(' ', 'T'));
  return isNaN(d.getTime()) ? null : d;
}

function formatDate(dateStr: string): string {
  const date = parseDate(dateStr);
  if (!date) return 'Không rõ ngày';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  const date = parseDate(dateStr);
  if (!date) return '-';
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Lấy tên bio / trang từ các field CRM có thể trả (và key lạ mở rộng). */
function pickBioDisplayName(item: ActivityHistoryItem): string | null {
  const raw = item as ActivityHistoryItem & Record<string, unknown>;
  const keys = [
    'bioPageTitle',
    'bioTitle',
    'ezlinkTitle',
    'ezlinkName',
    'pageTitle',
    'pageName',
    'sourceName',
    'blockName',
    'resourceTitle',
    'bioLinkTitle',
    'ezLinkTitle',
    'linkTitle',
  ] as const;
  for (const k of keys) {
    const v = raw[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return null;
}

function getActionLabel(item: ActivityHistoryItem, blockName: string | null): string {
  const { actionType } = item;
  switch (actionType) {
    case 'FORM_BIO': {
      const displayName = blockName || pickBioDisplayName(item) || item.formAction?.trim() || null;

      if (displayName) {
        return `Điền form — ${displayName}`;
      }
      return 'Điền form bio';
    }
    case 'PURCHASE_COURSE':
      return 'Mua khóa học';
    case 'PURCHASE_APPOINTMENT':
      return 'Đặt lịch hẹn';
    default:
      return actionType;
  }
}

function mapItem(item: ActivityHistoryItem, blockName: string | null): ActivityItem {
  return {
    id: String(item.id),
    email: item.email || '-',
    action: getActionLabel(item, blockName),
    time: formatTime(item.addedTime),
    name: item.fullName || '-',
    phone: item.phoneNumber || '-',
    checked: false,
    addedTime: item.addedTime,
  };
}

function groupByDate(items: ActivityItem[]): SectionData[] {
  const groups: Record<string, ActivityItem[]> = {};

  items.forEach((item) => {
    const date = parseDate(item.addedTime);
    if (!date) return;

    const dateKey = formatDate(item.addedTime);
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(item);
  });

  return Object.entries(groups)
    .map(([date, groupItems]) => ({
      title: date,
      count: groupItems.length,
      data: groupItems.sort(
        (a, b) =>
          (parseDate(b.addedTime)?.getTime() ?? 0) -
          (parseDate(a.addedTime)?.getTime() ?? 0)
      ),
    }))
    .sort(
      (a, b) =>
        (parseDate(b.data[0]?.addedTime)?.getTime() ?? 0) -
        (parseDate(a.data[0]?.addedTime)?.getTime() ?? 0)
    );
}

const ActivityHistoryScreen = () => {
  const dispatch = useAppDispatch();
  const { activities, activityPage, activityHasMore, activityLoading } = useAppSelector(
    (state) => state.roadmap
  );

  const [filter, setFilter] = useState('Tất cả nguồn');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const blockNameCache = React.useRef<Record<string, string | null>>({});
  const [blockNames, setBlockNames] = useState<Record<string, string | null>>({});

  const activityItems = activities.map((item) => {
    const cachedBlockName = blockNameCache.current[item.blockId] ?? blockNames[item.blockId] ?? null;
    return mapItem(item, cachedBlockName);
  });

  const dateGroups = groupByDate(activityItems);

  // Khi activities load xong, fetch blockName cho các FORM_BIO chưa có tên
  useEffect(() => {
    const formBioItems = activities.filter(
      (it) => it.actionType === 'FORM_BIO' && !blockNameCache.current[it.blockId]
    );

    if (formBioItems.length === 0) return;

    const validItems = formBioItems.filter(
      (it) => it.blockId && it.blockId !== '00000000-0000-0000-0000-000000000000'
    );

    if (validItems.length === 0) return;

    const seen = new Set<string>();
    const uniqueItems = validItems.filter((it) => {
      if (seen.has(it.blockId)) return false;
      seen.add(it.blockId);
      return true;
    });

    uniqueItems.forEach((item) => {
      fetchBlockDetails(item.blockId).then((res) => {
        blockNameCache.current[item.blockId] = res.blockName;
        setBlockNames((prev) => ({ ...prev, [item.blockId]: res.blockName }));
      });
    });
  }, [activities]);

  const loadData = useCallback((pageNum: number, isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else if (pageNum === 1) {
      // Loading handled by Redux
    } else {
      setLoadingMore(true);
    }

    dispatch(getActivityHistory({ page: pageNum, pageSize: 10 }))
      .finally(() => {
        setRefreshing(false);
        setLoadingMore(false);
      });
  }, [dispatch]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const onRefresh = () => {
    loadData(1, true);
  };

  const onEndReached = () => {
    if (!loadingMore && activityHasMore && !activityLoading) {
      loadData(activityPage + 1);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.dropdown}
        onPress={() => setDropdownOpen(!dropdownOpen)}
        activeOpacity={0.8}
      >
        <Text style={styles.dropdownText}>{filter}</Text>
        <Text style={styles.dropdownArrow}>{dropdownOpen ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {activityLoading && activities.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6D28D9" />
        </View>
      ) : (
        <SectionList
          sections={dateGroups}
          keyExtractor={(item, index) => `${item.id}_${index}`}
          showsVerticalScrollIndicator={false}
          style={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Không có hoạt động nào</Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.loadingMoreContainer}>
                <ActivityIndicator size="small" color="#6D28D9" />
              </View>
            ) : null
          }
          renderSectionHeader={({ section }) =>
            section.title && section.title !== 'Không rõ ngày' ? (
              <View style={styles.dateHeader}>
                <Text style={styles.dateText}>{section.title}</Text>
                <Text style={styles.dateCount}>{section.count} hoạt động</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardLeft}>
                <View style={styles.checkbox} />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.email}>{item.email}</Text>
                <View
                  style={[
                    styles.actionBadge,
                    { backgroundColor: getActionColor(item.action) },
                  ]}
                >
                  <Text style={styles.actionText} numberOfLines={3}>
                    {item.action}
                  </Text>
                </View>
                <View style={styles.infoCompactRow}>
                  <Text style={styles.infoTime}>{item.time}</Text>
                  <Text style={styles.infoDivider}>•</Text>
                  <Text style={styles.infoIconSmall}>👤</Text>
                  <Text style={styles.infoText} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.infoDivider}>•</Text>
                  <Text style={styles.infoIconSmall}>📞</Text>
                  <Text style={styles.infoText} numberOfLines={1}>{item.phone}</Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
};

export default ActivityHistoryScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    backgroundColor: color.backgroud,
  },
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0F0',
  },
  dropdownText: {
    fontSize: 14,
    color: '#333',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#888',
  },
  list: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingMoreContainer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
  },
  dateHeader: {
    marginTop: 8,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  dateCount: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#7C4DFF',
    borderWidth: 1,
    borderColor: '#E0E0F0',
  },
  cardLeft: {
    marginRight: 10,
    paddingTop: 2,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#C0C0D0',
  },
  cardContent: {
    flex: 1,
  },
  email: {
    fontSize: 13,
    fontWeight: '700',
    color: '#222',
    marginBottom: 5,
  },
  actionBadge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 5,
  },
  actionText: {
    fontSize: 12,
    color: '#444',
    flexShrink: 1,
  },
  time: {
    fontSize: 11,
    color: '#999',
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  infoIcon: {
    fontSize: 12,
    marginRight: 5,
  },
  infoText: {
    fontSize: 13,
    color: '#444',
  },
  infoCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  infoTime: {
    fontSize: 11,
    color: '#999',
  },
  infoDivider: {
    fontSize: 11,
    color: '#CCC',
  },
  infoIconSmall: {
    fontSize: 10,
  },
});
