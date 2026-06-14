import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { navigationRef } from '../../../app/navigation/navigationRef';
import { color } from '../../../shared/theme/colors';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { getContactList, getContactStatistics, setSortConfig } from '../store/roadmap.slice';
import type { User, SortConfig, ContactItem } from '../types/roadmap.types';

const StatCard = ({
  label,
  value,
  color: statColor,
  bg,
}: {
  label: string;
  value: string;
  color: string;
  bg: string;
}) => (
  <View style={[styles.statCard, { backgroundColor: bg }]}>
    <View style={styles.statHeader}>
      <Text style={styles.statLabel}>{label}</Text>
      <TouchableOpacity style={styles.infoBtn}>
        <Text style={styles.infoBtnText}>ⓘ</Text>
      </TouchableOpacity>
    </View>
    <Text style={[styles.statValue, { color: statColor }]}>{value}</Text>
  </View>
);

function formatAddedDate(addedTime: string): string {
  if (!addedTime) return '-';
  const m = addedTime.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return addedTime;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

const mapContactToUser = (item: ContactItem): User => ({
  id: String(item.id),
  email: item.email || '-',
  phone: item.phoneNumber || '-',
  name: item.fullName || '-',
  firePoints: item.firePoints ?? 0,
  addedTime: item.addedTime || '',
});

function sortUsers(users: User[], config: SortConfig): User[] {
  return [...users].sort((a, b) => {
    const { key, direction } = config;
    const asc = direction === 'asc';

    if (key === 'firePoints') {
      const d = a.firePoints - b.firePoints;
      if (d === 0) return 0;
      return asc ? d : -d;
    }

    if (key === 'addedTime') {
      const cmp = a.addedTime.localeCompare(b.addedTime);
      if (cmp === 0) return 0;
      return asc ? cmp : -cmp;
    }

    const aVal = String(a[key]).toLowerCase();
    const bVal = String(b[key]).toLowerCase();
    if (aVal < bVal) return asc ? -1 : 1;
    if (aVal > bVal) return asc ? 1 : -1;
    return 0;
  });
}

const UserListScreen = () => {
  const dispatch = useAppDispatch();
  const { contacts, contactPage, contactTotalCount, contactHasMore, contactLoading } = useAppSelector(
    (state) => state.roadmap
  );
  const { statistics, statisticsLoading } = useAppSelector((state) => state.roadmap);
  const { sortKey, sortDirection } = useAppSelector((state) => state.roadmap);

  const [refreshing, setRefreshing] = useState(false);

  const users = contacts.map(mapContactToUser);

  const loadStats = useCallback(() => {
    dispatch(getContactStatistics());
  }, [dispatch]);

  const loadUsers = useCallback((isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    dispatch(getContactList({ page: 1, pageSize: 100 }))
      .finally(() => {
        setRefreshing(false);
      });
  }, [dispatch]);

  useEffect(() => {
    loadStats();
    loadUsers();
  }, [loadStats, loadUsers]);

  const onRefresh = () => {
    loadStats();
    loadUsers(true);
  };

  const onEndReached = () => {
    // Load all data at once - no pagination needed
  };

  const handleSort = (key: keyof User) => {
    dispatch(
      setSortConfig({
        key,
        direction: sortKey === key ? (sortDirection === 'asc' ? 'desc' : 'asc') : 'desc',
      })
    );
  };

  const sortedUsers = sortUsers(users, { key: sortKey, direction: sortDirection });

  const openContactDetail = useCallback((userId: string) => {
    const id = Number(userId);
    if (Number.isNaN(id)) return;
    if (navigationRef.isReady()) {
      navigationRef.navigate('ContactDetail', { contactId: id });
    }
  }, []);

  const totalContacts = statistics?.totalContacts ?? '-';
  const totalEmailSent = statistics?.totalEmailSent ?? '-';
  const totalCustomer = statistics?.totalCustomer ?? '-';

  const renderSortIcon = (key: keyof User) => {
    if (sortKey !== key) return ' ↕';
    return sortDirection === 'asc' ? ' ↑' : ' ↓';
  };

  if (contactLoading && contacts.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#6D28D9" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.statsRow}>
        <StatCard
          label="Tổng data"
          value={String(totalContacts)}
          color="#1A73E8"
          bg="#EAF3FF"
        />
        <StatCard
          label="Email khả dụng"
          value={String(totalEmailSent)}
          color="#1A73E8"
          bg="#E8F9EF"
        />
        <StatCard
          label="Khách hàng"
          value={String(totalCustomer)}
          color="#F59E0B"
          bg="#EDE9FE"
        />
      </View>

      <View style={styles.tableContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            <View style={styles.tableHeader}>
              <View style={styles.checkboxCol}>
                <View style={styles.checkbox} />
              </View>
              <TouchableOpacity
                style={styles.emailCol}
                onPress={() => handleSort('email')}
              >
                <Text style={styles.headerCell}>Email{sortKey === 'email' ? renderSortIcon('email') : ' ↕'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.phoneCol}
                onPress={() => handleSort('phone')}
              >
                <Text style={styles.headerCell}>
                  Số điện thoại{renderSortIcon('phone')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.nameCol}
                onPress={() => handleSort('name')}
              >
                <Text style={styles.headerCell}>Tên{renderSortIcon('name')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.fireCol}
                onPress={() => handleSort('firePoints')}
              >
                <Text style={styles.headerCell}>
                  Điểm lửa{renderSortIcon('firePoints')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dateCol}
                onPress={() => handleSort('addedTime')}
              >
                <Text style={styles.headerCell}>
                  Ngày thêm{renderSortIcon('addedTime')}
                </Text>
              </TouchableOpacity>
              <View style={styles.actionsCol}>
                <Text style={styles.headerCell}>Thao tác</Text>
              </View>
            </View>

            <ScrollView
              style={styles.tableBody}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {sortedUsers.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>Không có người dùng nào</Text>
                </View>
              ) : (
                sortedUsers.map((item, index) => (
                  <View
                    key={item.id}
                    style={[
                      styles.tableRow,
                      index % 2 === 0 ? styles.rowEven : styles.rowOdd,
                    ]}
                  >
                    <View style={styles.checkboxCol}>
                      <View style={styles.checkbox} />
                    </View>
                    <Text style={[styles.cell, styles.emailCol]} numberOfLines={1}>
                      {item.email}
                    </Text>
                    <Text
                      style={[
                        styles.cell,
                        styles.phoneCol,
                        item.phone === '-' && styles.noData,
                      ]}
                      numberOfLines={1}
                    >
                      {item.phone}
                    </Text>
                    <Text
                      style={[
                        styles.cell,
                        styles.nameCol,
                        item.name === '-' && styles.noData,
                      ]}
                    >
                      {item.name}
                    </Text>
                    <View style={[styles.cellWrap, styles.fireCol]}>
                      <Text style={styles.cellFire}>{item.firePoints}</Text>
                      <Text style={styles.fireEmoji}> 🔥</Text>
                    </View>
                    <Text style={[styles.cell, styles.dateCol]} numberOfLines={1}>
                      {formatAddedDate(item.addedTime)}
                    </Text>
                    <View style={[styles.cellWrap, styles.actionsCol]}>
                      <TouchableOpacity
                        style={styles.detailBtn}
                        onPress={() => openContactDetail(item.id)}
                        accessibilityLabel="Xem chi tiết"
                      >
                        <Ionicons
                          name="document-text-outline"
                          size={18}
                          color="#1A73E8"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

export default UserListScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    backgroundColor: color.backgroud,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  infoBtn: {
    padding: 2,
  },
  infoBtnText: {
    fontSize: 12,
    color: '#999',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  tableContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F8',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5F0',
  },
  tableBody: {
    maxHeight: 500,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F8',
    minWidth: 720,
  },
  rowEven: {
    backgroundColor: '#fff',
  },
  rowOdd: {
    backgroundColor: '#FAFAFA',
  },
  checkboxCol: {
    width: 28,
    alignItems: 'center',
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#C0C0D0',
  },
  emailCol: {
    width: 140,
  },
  phoneCol: {
    width: 120,
  },
  nameCol: {
    width: 140,
  },
  fireCol: {
    width: 100,
  },
  dateCol: {
    width: 112,
  },
  actionsCol: {
    width: 88,
    alignItems: 'center',
  },
  cellWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cellFire: {
    fontSize: 14,
    color: '#333',
    fontVariant: ['tabular-nums'],
  },
  fireEmoji: {
    fontSize: 13,
  },
  detailBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#1A73E8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  headerCell: {
    fontSize: 13,
    fontWeight: '700',
    color: '#555',
  },
  cell: {
    fontSize: 14,
    color: '#333',
  },
  noData: {
    color: '#BBBBCC',
    fontStyle: 'italic',
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#888',
  },
});
