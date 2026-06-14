import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Pressable,
  Linking,
} from 'react-native';
import { navigationRef } from '../../../app/navigation/navigationRef';
import { color } from '../../../shared/theme/colors';
import { fetchTags, type TagItem } from '../api/tagApi';

const TAG_TYPES = [
  { key: 'all', label: 'Tất cả loại' },
  { key: 'form_bio', label: 'Form Bio' },
  { key: 'appointment', label: 'Appointment' },
  { key: 'academy', label: 'Academy' },
  { key: 'course', label: 'Course' },
  { key: 'shop', label: 'Shop' },
  { key: 'community', label: 'Community' },
];

const TYPE_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  form_bio: { bg: '#E8F4FF', text: '#0066CC', label: 'Form Bio' },
  appointment: { bg: '#FFF3E0', text: '#E65100', label: 'Appointment' },
  academy: { bg: '#E8F5E9', text: '#2E7D32', label: 'Academy' },
  course: { bg: '#F3E5F5', text: '#7B1FA2', label: 'Course' },
  shop: { bg: '#FFEBEE', text: '#C62828', label: 'Shop' },
  community: { bg: '#E0F7FA', text: '#00838F', label: 'Community' },
};

function getTypeStyle(type: string) {
  return TYPE_COLORS[type] || { bg: '#F5F5F5', text: '#666666', label: type };
}

const TagScreen = () => {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const loadData = useCallback(async (pageNum: number, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
        setPage(1);
      } else if (pageNum === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const response = await fetchTags({ page: pageNum, pageSize: 10 });

      if (isRefresh || pageNum === 1) {
        setTags(response.list);
      } else {
        setTags(prev => [...prev, ...response.list]);
      }

      setTotalCount(response.totalCount);
      setHasMore(response.list.length === 10);
      setPage(pageNum);
    } catch (error) {
      console.error('Error loading tags:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const onRefresh = () => loadData(1, true);

  const onEndReached = () => {
    if (!loadingMore && hasMore) loadData(page + 1);
  };

  const handleTagPress = (tag: TagItem) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('TagDetail', { tagId: tag.id, tagName: tag.name });
    }
  };

  const handleEmailPress = (tag: TagItem) => {
    const url = `https://account.ezsharing.vn/marketing/templates?emailType=broadcast&subId=${tag.id}&subType=${tag.type}`;
    Linking.openURL(url);
  };

  // Table row
  const renderRow = ({ item, index }: { item: TagItem; index: number }) => {
    const typeStyle = getTypeStyle(item.type);
    return (
      <TouchableOpacity
        style={[styles.row, index % 2 === 0 ? styles.rowEven : styles.rowOdd]}
        // onPress={() => handleTagPress(item)}
        activeOpacity={0.7}
        disabled
      >
        {/* Tên thẻ */}
        <View style={styles.colName}>
          <Text style={styles.cellName} numberOfLines={2}>{item.name}</Text>
        </View>

        {/* Số học viên */}
        <View style={styles.colCount}>
          <Text style={styles.cellCount}>{item.count}</Text>
        </View>

        {/* Tag badge */}
        <View style={styles.colTag}>
          <View style={[styles.badge, { backgroundColor: typeStyle.bg }]}>
            <Text style={[styles.badgeText, { color: typeStyle.text }]}>
              {typeStyle.label}
            </Text>
          </View>
        </View>

        {/* Hành động */}
        <View style={styles.colAction}>
          <TouchableOpacity
            style={styles.emailBtn}
            onPress={() => handleEmailPress(item)}
          >
            <Text style={styles.emailBtnText}>✉ Email</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => {
    const selectedFilter = TAG_TYPES.find(t => t.key === filterType);
    return (
      <View>
        {/* Toolbar */}
        <View style={styles.toolbar}>
          <View style={styles.titleRow}>
            {/* <Text style={styles.diamond}>◆</Text> */}
            <Text style={styles.screenTitle}>Danh sách Tag</Text>
            <Text style={styles.totalCount}>({totalCount})</Text>
          </View>
          <TouchableOpacity
            style={styles.filterBox}
            onPress={() => setFilterModalVisible(true)}
          >
            <Text style={styles.filterText}>{selectedFilter?.label || 'Tất cả loại'}</Text>
            <Text style={styles.filterArrow}>▼</Text>
          </TouchableOpacity>
        </View>

        {/* Table header */}
        <View style={styles.tableHead}>
          <View style={styles.colName}><Text style={styles.thText}>Tên thẻ</Text></View>
          <View style={styles.colCount}><Text style={styles.thText}>Số HV</Text></View>
          <View style={styles.colTag}><Text style={styles.thText}>Tag</Text></View>
          <View style={styles.colAction}><Text style={styles.thText}>Hành động</Text></View>
        </View>

        {/* Filter Modal */}
        <Modal
          visible={filterModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setFilterModalVisible(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setFilterModalVisible(false)}
          >
            <View style={styles.filterDropdown}>
              {TAG_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.key}
                  style={[
                    styles.filterOption,
                    filterType === type.key && styles.filterOptionActive,
                  ]}
                  onPress={() => {
                    setFilterType(type.key);
                    setFilterModalVisible(false);
                    loadData(1, true);
                  }}
                >
                  <Text
                    style={[
                      styles.filterOptionText,
                      filterType === type.key && styles.filterOptionTextActive,
                    ]}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Pressable>
        </Modal>
      </View>
    );
  };

  const renderFooter = () => (
    <View style={styles.pagination}>
      <TouchableOpacity
        style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}
        onPress={() => page > 1 && loadData(page - 1)}
        disabled={page === 1}
      >
        <Text style={styles.pageBtnText}>‹</Text>
      </TouchableOpacity>
      <View style={[styles.pageBtn, styles.pageBtnActive]}>
        <Text style={[styles.pageBtnText, styles.pageBtnActiveText]}>{page}</Text>
      </View>
      <TouchableOpacity
        style={[styles.pageBtn, !hasMore && styles.pageBtnDisabled]}
        onPress={() => hasMore && loadData(page + 1)}
        disabled={!hasMore}
      >
        <Text style={styles.pageBtnText}>›</Text>
      </TouchableOpacity>
      {loadingMore && <ActivityIndicator size="small" color="#1A73E8" style={{ marginLeft: 8 }} />}
    </View>
  );

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Không có tag nào</Text>
        <Text style={styles.emptySubtext}>
          Các tag sẽ xuất hiện khi có người điền form hoặc tương tác
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={tags}
        keyExtractor={(item) => item.id}
        renderItem={renderRow}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#1A73E8']}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
      />

      {loading && tags.length === 0 && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#1A73E8" />
        </View>
      )}
    </View>
  );
};

export default TagScreen;

const COL_NAME = 0.40;
const COL_COUNT = 0.15;
const COL_TAG = 0.25;
const COL_ACTION = 0.20;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  listContent: {
    paddingBottom: 24,
  },

  // Toolbar
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#DCE5EF',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  diamond: {
    color: '#E53E3E',
    fontSize: 16,
  },
  screenTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  totalCount: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  filterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CCD6E0',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FFF',
    gap: 6,
  },
  filterText: {
    fontSize: 13,
    color: '#555',
  },
  filterArrow: {
    fontSize: 10,
    color: '#888',
  },

  // Table header
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#DCE9F5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#CCD6E0',
  },
  thText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2D3748',
  },

  // Rows
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  rowEven: { backgroundColor: '#FFFFFF' },
  rowOdd: { backgroundColor: '#F7FAFD' },

  // Columns
  colName: { flex: COL_NAME, paddingRight: 8 },
  colCount: { flex: COL_COUNT, alignItems: 'center' },
  colTag: { flex: COL_TAG, alignItems: 'flex-start' },
  colAction: { flex: COL_ACTION, alignItems: 'flex-end' },

  cellName: {
    fontSize: 13,
    color: '#1A1A2E',
    fontWeight: '400',
  },
  cellCount: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500',
    textAlign: 'center',
  },

  // Badge
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // Email button
  emailBtn: {
    backgroundColor: '#1A73E8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 5,
  },
  emailBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },

  // Pagination
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EEF2F7',
    gap: 6,
  },
  pageBtn: {
    width: 30,
    height: 30,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#CCD6E0',
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageBtnActive: {
    backgroundColor: '#1A73E8',
    borderColor: '#1A73E8',
  },
  pageBtnDisabled: {
    opacity: 0.35,
  },
  pageBtnText: {
    fontSize: 14,
    color: '#444',
    fontWeight: '600',
  },
  pageBtnActiveText: {
    color: '#FFF',
  },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: '#FFF',
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  emptySubtext: {
    fontSize: 13,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Filter Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterDropdown: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 8,
    minWidth: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  filterOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  filterOptionActive: {
    backgroundColor: '#E8F4FF',
  },
  filterOptionText: {
    fontSize: 14,
    color: '#333',
  },
  filterOptionTextActive: {
    color: '#0066CC',
    fontWeight: '600',
  },
});