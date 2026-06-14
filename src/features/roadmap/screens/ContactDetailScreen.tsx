import React, { useCallback, useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useNavigation, useRoute } from "@react-navigation/native";

import AppHeader from "../../../shared/components/ui/Header/AppHeader";
import { gradients } from "../../../shared/theme/gradients";
import { color } from "../../../shared/theme/colors";
import { fetchContactDetails, fetchContactNotes, fetchContactTasks, NoteItem, TaskItem } from "../api/contactApi";
import AddTaskModal from "../components/AddTaskModal";
import type { ContactDetailPayload } from "../types/roadmap.types";
import { useTaskReminder, type ServerTask } from "../../../shared/notifications/useTaskReminder.hook";

type DetailTab = "info" | "activity" | "learning" | "notes" | "tasks";

const TABS: { key: DetailTab; label: string }[] = [
  { key: "info", label: "Thông tin" },
  { key: "activity", label: "Lịch sử hoạt động" },
  { key: "learning", label: "Học tập" },
  { key: "notes", label: "Ghi chú" },
  { key: "tasks", label: "Task" },
];

const ACTION_TYPE_LABELS: Record<string, string> = {
  FORM_BIO: "Đã điền vào form bio",
};

function formatDateDMY(isoLike: string | null | undefined): string {
  if (!isoLike) return "-";
  const m = String(isoLike).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoLike;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function formatDateTimeDisplay(isoLike: string): string {
  const m = isoLike.trim().match(
    /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/
  );
  if (!m) return isoLike;
  return `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}:${m[6]}`;
}

function actionLabel(actionType: string): string {
  return ACTION_TYPE_LABELS[actionType] ?? actionType;
}

function displayOrUpdate(s: string | null | undefined): string {
  const t = s?.trim();
  if (!t) return "Chưa cập nhật";
  return t;
}

export default function ContactDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const contactId = route.params?.contactId as number | undefined;

  const [detail, setDetail] = useState<ContactDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("info");

  // Notes state
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesPage, setNotesPage] = useState(1);
  const [notesTotalPages, setNotesTotalPages] = useState(1);
  const [notesRefreshing, setNotesRefreshing] = useState(false);

  // Ref to track if notes have been loaded for current email
  const notesLoadedForEmail = useRef<string | null>(null);

  // Task reminder sync
  const { syncFromServer } = useTaskReminder();

  // Task state
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksPage, setTasksPage] = useState(1);
  const [tasksTotalPages, setTasksTotalPages] = useState(1);
  const [tasksRefreshing, setTasksRefreshing] = useState(false);
  const tasksLoadedForEmail = useRef<string | null>(null);

  // Task modal state
  const [taskModalVisible, setTaskModalVisible] = useState(false);

  const loadNotes = useCallback(async (page = 1, isRefresh = false) => {
    if (!detail?.email) return;

    if (isRefresh) {
      setNotesRefreshing(true);
    } else if (page === 1) {
      setNotesLoading(true);
    }

    try {
      const result = await fetchContactNotes({
        email: detail.email,
        page,
        pageSize: 5,
      });

      if (isRefresh || page === 1) {
        setNotes(result.list || []);
      } else {
        setNotes(prev => [...(prev || []), ...(result.list || [])]);
      }
      setNotesTotalPages(result.totalPages || 1);
      setNotesPage(page);
    } catch (err) {
      console.log("[ContactDetail] loadNotes error:", err);
      setNotes([]);
    } finally {
      setNotesLoading(false);
      setNotesRefreshing(false);
    }
  }, [detail?.email]);

  const load = useCallback(async () => {
    if (contactId == null) {
      setError("Thiếu mã liên hệ.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchContactDetails(contactId);
      setDetail(data);
    } catch {
      setError("Không tải được chi tiết liên hệ.");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [contactId]);

  useEffect(() => {
    load();
  }, [load]);

  // Load notes when switching to notes tab
  useEffect(() => {
    if (activeTab === "notes") {
      // Reset if email changed
      if (notesLoadedForEmail.current !== detail?.email) {
        notesLoadedForEmail.current = detail?.email || null;
        setNotes([]);
        setNotesPage(1);
      }
      if (detail?.email) {
        loadNotes(1);
      }
    }
  }, [activeTab, detail?.email, loadNotes]);

  const handleNotesRefresh = useCallback(() => {
    loadNotes(1, true);
  }, [loadNotes]);

  const handleNotesLoadMore = useCallback(() => {
    if (notesPage < notesTotalPages && !notesLoading) {
      loadNotes(notesPage + 1);
    }
  }, [notesPage, notesTotalPages, notesLoading, loadNotes]);

  // Load tasks function
  const loadTasks = useCallback(async (page = 1, isRefresh = false) => {
    if (!detail?.email) return;

    if (isRefresh) {
      setTasksRefreshing(true);
    } else if (page === 1) {
      setTasksLoading(true);
    }

    try {
      const result = await fetchContactTasks({
        email: detail.email,
        page,
        pageSize: 5,
      });

      if (isRefresh || page === 1) {
        setTasks(result.list || []);
        
        // Sync new tasks to reminder system (for tasks added on web)
        if (page === 1 && result.list) {
          const serverTasks = result.list.map(t => ({
            id: t.id,
            contactId: t.contactId,
            email: t.email,
            title: t.title,
            description: t.description,
            time: t.time,
            status: t.status,
            contactName: detail?.fullName,
          })) as ServerTask[];
          syncFromServer(serverTasks);
        }
      } else {
        setTasks(prev => [...(prev || []), ...(result.list || [])]);
      }
      setTasksTotalPages(result.totalPages || 1);
      setTasksPage(page);
    } catch (err) {
      console.log("[ContactDetail] loadTasks error:", err);
      setTasks([]);
    } finally {
      setTasksLoading(false);
      setTasksRefreshing(false);
    }
  }, [detail?.email]);

  // Load tasks when switching to tasks tab
  useEffect(() => {
    if (activeTab === "tasks") {
      if (tasksLoadedForEmail.current !== detail?.email) {
        tasksLoadedForEmail.current = detail?.email || null;
        setTasks([]);
        setTasksPage(1);
      }
      if (detail?.email) {
        loadTasks(1);
      }
    }
  }, [activeTab, detail?.email, loadTasks]);

  const handleTasksRefresh = useCallback(() => {
    loadTasks(1, true);
  }, [loadTasks]);

  const handleTasksLoadMore = useCallback(() => {
    if (tasksPage < tasksTotalPages && !tasksLoading) {
      loadTasks(tasksPage + 1);
    }
  }, [tasksPage, tasksTotalPages, tasksLoading, loadTasks]);

  const handleAddNote = useCallback(async () => {
    if (contactId == null) return;
    navigation.navigate("AddNote", {
      contactId,
      email: detail?.email,
      fullName: detail?.fullName,
    });
  }, [contactId, navigation, detail]);

  const renderTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabRow}
    >
      {TABS.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabBtn, active && styles.tabBtnActive]}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.85}
          >
            <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const renderInfoTab = (d: ContactDetailPayload) => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>THÔNG TIN CÁ NHÂN</Text>
      <View style={styles.twoColRow}>
        <View style={styles.col}>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Họ và tên</Text>
            <Text style={styles.fieldValue}>{displayOrUpdate(d.fullName)}</Text>
          </View>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Ngày sinh</Text>
            <Text style={styles.fieldValue}>
              {d.birthday ? formatDateDMY(d.birthday) : "Chưa cập nhật"}
            </Text>
          </View>
        </View>
        <View style={styles.col}>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Số điện thoại</Text>
            <Text style={styles.fieldValue}>
              {displayOrUpdate(d.phoneNumber)}
            </Text>
          </View>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Email</Text>
            <Text style={[styles.fieldValue, styles.emailValue]}>
              {d.email?.trim() ? d.email : "Chưa cập nhật"}
            </Text>
          </View>
        </View>
      </View>

      {d.listCustomField?.length ? (
        <>
          <Text style={[styles.sectionTitle, styles.sectionTitleSpaced]}>
            THÔNG TIN BỔ SUNG
          </Text>
          {d.listCustomField.map((f) => (
            <View key={f.fieldId} style={styles.customRow}>
              <Text style={styles.fieldLabel}>{f.fieldName}</Text>
              <Text style={styles.fieldValue}>{f.fieldValue || "—"}</Text>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );

  const renderActivityTab = (d: ContactDetailPayload) => {
    const actions = d.actions ?? [];
    if (actions.length === 0) {
      return (
        <View style={styles.emptyTab}>
          <Text style={styles.emptyTabText}>Chưa có hoạt động.</Text>
        </View>
      );
    }
    return (
      <View>
        {actions.map((a, idx) => (
          <View
            key={`${a.actionType}-${a.addedTime}-${idx}`}
            style={styles.activityCard}
          >
            <View style={styles.activityAvatar}>
              <Ionicons name="person" size={22} color="#9CA3AF" />
            </View>
            <View style={styles.activityTextWrap}>
              <Text style={styles.activityText}>
                <Text style={styles.activityBold}>
                  {actionLabel(a.actionType)}
                </Text>
                {" - Thực hiện vào lúc "}
                {formatDateTimeDisplay(a.addedTime)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderPlaceholderTab = (message: string) => (
    <View style={styles.emptyTab}>
      <Text style={styles.emptyTabText}>{message}</Text>
    </View>
  );

  const   renderNotesTab = () => {
    const notesList = notes || [];
    if (notesLoading && notesList.length === 0) {
      return (
        <View style={[styles.notesLoadingContainer, { marginTop: 12 }]}>
          <ActivityIndicator size="small" color="#4F46E5" />
          <Text style={styles.notesLoadingText}>Đang tải ghi chú...</Text>
        </View>
      );
    }

    if (notesList.length === 0) {
      return (
        <View style={[styles.emptyTab, { marginTop: 12 }]}>
          <Ionicons name="document-text-outline" size={48} color="#D1D5DB" />
          <Text style={[styles.emptyTabText, { marginTop: 12 }]}>
            Chưa có ghi chú nào.
          </Text>
        </View>
      );
    }

    return (
      <View style={{ marginTop: 12 }}>
        <FlatList
          data={notesList}
          keyExtractor={(item, index) => String(item?.id || index)}
          renderItem={({ item }) => (
            <View style={styles.noteCard}>
              <View style={styles.noteHeader}>
                <View style={styles.noteIconWrap}>
                  <Ionicons name="document-text" size={18} color="#4F46E5" />
                </View>
                <View style={styles.noteMeta}>
                  {item?.title ? (
                    <Text style={styles.noteTitle}>{item.title}</Text>
                  ) : null}
                  <Text style={styles.noteDate}>
                    {item?.createdAt ? formatDateTimeDisplay(item.createdAt) : "-"}
                  </Text>
                </View>
              </View>
              <Text style={styles.noteDescription}>{item?.description || ""}</Text>
            </View>
          )}
          contentContainerStyle={styles.notesList}
          refreshControl={
            <RefreshControl
              refreshing={notesRefreshing}
              onRefresh={handleNotesRefresh}
              tintColor="#4F46E5"
            />
          }
          onEndReached={handleNotesLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            notesLoading && notesList.length > 0 ? (
              <View style={styles.notesFooter}>
                <ActivityIndicator size="small" color="#4F46E5" />
              </View>
            ) : null
          }
          scrollEnabled={false}
        />
      </View>
    );
  };

  const renderTasksTab = () => {
    const tasksList = tasks || [];
    if (tasksLoading && tasksList.length === 0) {
      return (
        <View style={[styles.notesLoadingContainer, { marginTop: 12 }]}>
          <ActivityIndicator size="small" color="#059669" />
          <Text style={styles.notesLoadingText}>Đang tải công việc...</Text>
        </View>
      );
    }

    if (tasksList.length === 0) {
      return (
        <View style={[styles.emptyTab, { marginTop: 12 }]}>
          <Ionicons name="checkmark-circle-outline" size={48} color="#D1D5DB" />
          <Text style={[styles.emptyTabText, { marginTop: 12 }]}>
            Chưa có công việc nào.
          </Text>
        </View>
      );
    }

    return (
      <View style={{ marginTop: 12 }}>
        <FlatList
          data={tasksList}
          keyExtractor={(item, index) => String(item?.id || index)}
          renderItem={({ item }) => (
            <View style={styles.taskCard}>
              <View style={styles.noteHeader}>
                <View style={[styles.noteIconWrap, { backgroundColor: "#D1FAE5" }]}>
                  <Ionicons name="checkmark-circle" size={18} color="#059669" />
                </View>
                <View style={styles.noteMeta}>
                  {item?.title ? (
                    <Text style={styles.noteTitle}>{item.title}</Text>
                  ) : null}
                  <Text style={styles.noteDate}>
                    {item?.time ? formatDateTimeDisplay(item.time) : "-"}
                  </Text>
                </View>
                <View style={[styles.statusBadge, item?.status === "1" ? styles.statusDone : styles.statusPending]}>
                  {/* <Text style={[styles.statusText, item?.status === "1" ? styles.statusTextDone : styles.statusTextPending]}>
                    {item?.status === "1" ? "Hoàn thành" : "Chưa xong"}
                  </Text> */}
                </View>
              </View>
              <Text style={styles.noteDescription}>{item?.description?.replace(/<\/?p>/g, "") || ""}</Text>
            </View>
          )}
          contentContainerStyle={styles.notesList}
          refreshControl={
            <RefreshControl
              refreshing={tasksRefreshing}
              onRefresh={handleTasksRefresh}
              tintColor="#059669"
            />
          }
          onEndReached={handleTasksLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            tasksLoading && tasksList.length > 0 ? (
              <View style={styles.notesFooter}>
                <ActivityIndicator size="small" color="#059669" />
              </View>
            ) : null
          }
          scrollEnabled={false}
        />
      </View>
    );
  };

  const renderTabBody = () => {
    if (!detail) return null;
    switch (activeTab) {
      case "info":
        return renderInfoTab(detail);
      case "activity":
        return renderActivityTab(detail);
      case "learning":
        return renderPlaceholderTab("Chưa có dữ liệu học tập.");
      case "notes":
        return renderNotesTab();
      case "tasks":
        return renderTasksTab();
      default:
        return null;
    }
  };

  if (loading && !detail) {
    return (
      <View style={styles.screen}>
        <LinearGradient
          colors={gradients.primaryVertical.colors}
          style={styles.headerBg}
        >
          <SafeAreaView edges={["top"]}>
            <AppHeader
              title="Chi tiết liên hệ"
              leftMode="back"
              onPressLeft={() => navigation.goBack()}
              useGradient={false}
              containerStyle={{ backgroundColor: "transparent" }}
            />
          </SafeAreaView>
        </LinearGradient>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </View>
    );
  }

  if (error && !detail) {
    return (
      <View style={styles.screen}>
        <LinearGradient
          colors={gradients.primaryVertical.colors}
          style={styles.headerBg}
        >
          <SafeAreaView edges={["top"]}>
            <AppHeader
              title="Chi tiết liên hệ"
              leftMode="back"
              onPressLeft={() => navigation.goBack()}
              useGradient={false}
              containerStyle={{ backgroundColor: "transparent" }}
            />
          </SafeAreaView>
        </LinearGradient>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={styles.retryBtnText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const d = detail!;

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={gradients.primaryVertical.colors}
        style={styles.headerBg}
      >
        <SafeAreaView edges={["top"]}>
          <AppHeader
            title="Chi tiết liên hệ"
            leftMode="back"
            onPressLeft={() => navigation.goBack()}
            useGradient={false}
            containerStyle={{ backgroundColor: "transparent" }}
          />
        </SafeAreaView>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <Ionicons name="person" size={40} color="#B0B0B8" />
          </View>
          <View style={styles.profileMeta}>
            <Text style={styles.profileName}>{displayOrUpdate(d.fullName)}</Text>
            {d.email?.trim() ? (
              <Text style={styles.profileEmail}>{d.email}</Text>
            ) : null}
            <Text style={styles.profilePhone}>
              {d.phoneNumber?.trim() || "—"}
            </Text>
            <Text style={styles.profileMember}>
              Thành viên từ: {formatDateDMY(d.addedTime)}
            </Text>
          </View>
        </View>

        <View style={styles.tabBarCard}>{renderTabs()}</View>

        {/* Action buttons above content */}
        {activeTab === "notes" && contactId != null && (
          <TouchableOpacity
            style={[styles.addNoteBtn, { marginBottom: 12 }]}
            onPress={handleAddNote}
            activeOpacity={0.88}
            accessibilityLabel="Thêm ghi chú"
          >
            <Ionicons name="create-outline" size={20} color="#fff" />
            <Text style={styles.addNoteBtnText}>Thêm ghi chú</Text>
          </TouchableOpacity>
        )}

        {activeTab === "tasks" && contactId != null && (
          <TouchableOpacity
            style={[styles.addTaskBtn, { marginBottom: 12 }]}
            onPress={() => setTaskModalVisible(true)}
            activeOpacity={0.88}
            accessibilityLabel="Thêm công việc"
          >
            <Ionicons name="add-circle-outline" size={20} color="#fff" />
            <Text style={styles.addTaskBtnText}>Thêm công việc</Text>
          </TouchableOpacity>
        )}

        {renderTabBody()}
      </ScrollView>

      <AddTaskModal
        visible={taskModalVisible}
        onClose={() => setTaskModalVisible(false)}
        contactId={contactId}
        email={detail?.email}
        fullName={detail?.fullName}
        onSuccess={() => {
          // Refresh tasks list
          tasksLoadedForEmail.current = null;
          loadTasks(1, true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.backgroud,
  },
  headerBg: {
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 32,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    color: "#666",
    fontSize: 14,
  },
  errorText: {
    color: "#B91C1C",
    textAlign: "center",
    fontSize: 15,
  },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#4F46E5",
    borderRadius: 10,
  },
  retryBtnText: {
    color: "#fff",
    fontWeight: "600",
  },
  profileCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E8EF",
    padding: 14,
    marginBottom: 10,
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#E8E8ED",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  profileMeta: {
    flex: 1,
    justifyContent: "center",
  },
  profileName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111",
  },
  profileEmail: {
    fontSize: 14,
    color: "#1A73E8",
    marginTop: 4,
  },
  profilePhone: {
    fontSize: 14,
    color: "#333",
    marginTop: 2,
  },
  profileMember: {
    fontSize: 13,
    color: "#888",
    marginTop: 6,
  },
  addNoteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1A73E8",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  addNoteBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },
  addTaskBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#059669",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  addTaskBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },
  tabBarCard: {
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
    gap: 4,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  tabBtnActive: {
    borderColor: "#1A73E8",
    backgroundColor: "#fff",
  },
  tabLabel: {
    fontSize: 13,
    color: "#111",
    fontWeight: "500",
  },
  tabLabelActive: {
    color: "#1A73E8",
    fontWeight: "600",
  },
  tabContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E8EF",
    padding: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#9CA3AF",
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  sectionTitleSpaced: {
    marginTop: 16,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 16,
  },
  col: {
    flex: 1,
  },
  fieldBlock: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },
  fieldValue: {
    fontSize: 14,
    color: "#111",
    marginTop: 4,
    fontWeight: "400",
  },
  emailValue: {
    color: "#1A73E8",
  },
  customRow: {
    marginBottom: 14,
  },
  activityCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E8EF",
    padding: 12,
    marginBottom: 10,
  },
  activityAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  activityTextWrap: {
    flex: 1,
    paddingTop: 2,
  },
  activityText: {
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
  },
  activityBold: {
    fontWeight: "700",
    color: "#111",
  },
  emptyTab: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E8EF",
    padding: 28,
    alignItems: "center",
  },
  emptyTabText: {
    fontSize: 14,
    color: "#888",
  },
  notesHint: {
    textAlign: "center",
    lineHeight: 22,
  },
  notesList: {
    paddingBottom: 8,
  },
  notesLoadingContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E8EF",
    padding: 28,
    alignItems: "center",
  },
  notesLoadingText: {
    marginTop: 8,
    fontSize: 14,
    color: "#888",
  },
  notesFooter: {
    paddingVertical: 12,
    alignItems: "center",
  },
  noteCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E8E8EF",
    padding: 14,
    marginBottom: 10,
  },
  taskCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D1FAE5",
    padding: 14,
    marginBottom: 10,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  noteIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  noteMeta: {
    flex: 1,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111",
    marginBottom: 2,
  },
  noteDate: {
    fontSize: 12,
    color: "#888",
  },
  noteDescription: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPending: {
    backgroundColor: "#FEF3C7",
  },
  statusDone: {
    backgroundColor: "#D1FAE5",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  statusTextPending: {
    color: "#92400E",
  },
  statusTextDone: {
    color: "#065F46",
  },
});
