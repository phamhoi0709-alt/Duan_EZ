import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import AppHeader from '../../../shared/components/ui/Header/AppHeader';
import { gradients } from '../../../shared/theme/gradients';
import { fetchStudentListByCourse, type StudentItem } from '../api/tagApi';

const TagDetailScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { tagId, tagName } = route.params || {};

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const loadData = useCallback(async (pageNum: number, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
        setPage(1);
      } else if (pageNum === 1) {
        setLoading(true);
      }

      const response = await fetchStudentListByCourse({
        courseId: Number(tagId),
        page: pageNum,
        pageSize: 10,
        orderBy: 'course_order.id',
        orderDir: '',
      });

      if (isRefresh || pageNum === 1) {
        setStudents(response.list);
      } else {
        setStudents(prev => [...prev, ...response.list]);
      }

      setTotalCount(response.totalCount);
      setHasMore(response.list.length === 10);
      setPage(pageNum);
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tagId]);

  useEffect(() => {
    if (tagId) {
      loadData(1);
    }
  }, [tagId, loadData]);

  const onRefresh = () => loadData(1, true);

  const onEndReached = () => {
    if (hasMore) loadData(page + 1);
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN');
    } catch {
      return dateString;
    }
  };

  const getPaymentStatusText = (status: number) => {
    switch (status) {
      case 0: return 'Chưa thanh toán';
      case 1: return 'Đã thanh toán';
      case 2: return 'Đã hoàn tiền';
      default: return 'N/A';
    }
  };

  const renderRow = ({ item, index }: { item: StudentItem; index: number }) => (
    <View style={[styles.row, index % 2 === 0 ? styles.rowEven : styles.rowOdd]} pointerEvents="none">
      <View style={styles.colEmail}>
        <Text style={styles.cellText} numberOfLines={1}>{item.email || '-'}</Text>
      </View>
      <View style={styles.colPhone}>
        <Text style={styles.cellText}>{item.phoneNumber || '-'}</Text>
      </View>
      <View style={styles.colName}>
        <Text style={styles.cellText} numberOfLines={1}>{item.fullName || '-'}</Text>
      </View>
      <View style={styles.colProgress}>
        <Text style={styles.cellText}>{item.progress}%</Text>
      </View>
      <View style={styles.colPayment}>
        <Text style={styles.cellText}>{getPaymentStatusText(item.paymentStatus)}</Text>
      </View>
      <View style={styles.colDate}>
        <Text style={styles.cellText}>{formatDate(item.orderTime)}</Text>
      </View>
      <View style={styles.colAction}>
        {/* <TouchableOpacity style={styles.viewBtn}>
          <Text style={styles.viewBtnText}>Xem</Text>
        </TouchableOpacity> */}
      </View>
    </View>
  );

  const renderHeader = () => (
    <View>
      <View style={styles.tableHead}>
        <View style={styles.colEmail}><Text style={styles.thText}>Email</Text></View>
        <View style={styles.colPhone}><Text style={styles.thText}>Điện thoại</Text></View>
        <View style={styles.colName}><Text style={styles.thText}>Tên</Text></View>
        <View style={styles.colProgress}><Text style={styles.thText}>Tiến độ</Text></View>
        <View style={styles.colPayment}><Text style={styles.thText}>Thanh toán</Text></View>
        <View style={styles.colDate}><Text style={styles.thText}>Ngày mua</Text></View>
        <View style={styles.colAction}><Text style={styles.thText}></Text></View>
      </View>
    </View>
  );

  const renderFooter = () => (
    <View style={styles.pagination}>
      <Text style={styles.paginationText}>
        Trang {page} • {totalCount} học viên
      </Text>
    </View>
  );

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Không có học viên nào</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" />

      <LinearGradient
        colors={gradients.primaryVertical.colors}
        style={styles.gradientWrap}
      >
        <SafeAreaView edges={['top', 'left', 'right']}>
          <AppHeader
            title={tagName || 'Chi tiết Tag'}
            useGradient={false}
            leftMode="back"
            onPressLeft={() => navigation.goBack()}
            containerStyle={{
              backgroundColor: 'transparent',
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
            }}
          />
        </SafeAreaView>
      </LinearGradient>

      <FlatList
        data={students}
        keyExtractor={(item) => String(item.userId)}
        renderItem={renderRow}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1A73E8']} />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
      />

      {loading && students.length === 0 && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#1A73E8" />
        </View>
      )}
    </View>
  );
};

export default TagDetailScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  gradientWrap: {
    paddingBottom: 0,
  },
  listContent: {
    paddingBottom: 24,
  },

  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#DCE9F5',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#CCD6E0',
  },
  thText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2D3748',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  rowEven: { backgroundColor: '#FFFFFF' },
  rowOdd: { backgroundColor: '#F7FAFD' },

  colEmail: { flex: 1.2, paddingRight: 4 },
  colPhone: { flex: 0.9, paddingRight: 4 },
  colName: { flex: 1, paddingRight: 4 },
  colProgress: { flex: 0.7, paddingRight: 4 },
  colPayment: { flex: 0.9, paddingRight: 4 },
  colDate: { flex: 0.8 },
  colAction: { flex: 0.6, alignItems: 'flex-end' },

  cellText: {
    fontSize: 12,
    color: '#333',
  },

  viewBtn: {
    backgroundColor: '#1A73E8',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
  },
  viewBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },

  pagination: {
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EEF2F7',
  },
  paginationText: {
    fontSize: 13,
    color: '#666',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#FFF',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
