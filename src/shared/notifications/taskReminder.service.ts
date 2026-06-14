import { Platform } from "react-native";
import notifee, {
    AndroidImportance,
    TriggerType,
    TimestampTrigger,
    AndroidChannel,
} from "@notifee/react-native";

const TASK_CHANNEL_ID = "task_reminder";
const APP_NOTIFICATION_ICON = "ic_stat_notify";
const APP_LARGE_ICON = "ic_launcher";
const APP_NOTIFICATION_COLOR = "#4F46E5";

export interface ScheduledReminder {
    id: string;
    taskId: number;
    triggerTime: number;
    notificationId: string;
}

export interface TaskReminderData {
    taskId: number;
    title: string;
    description: string;
    contactName?: string;
    contactId?: number;
}

const REMINDER_INTERVALS_MS = [
    { label: "12 tiếng", ms: 12 * 60 * 60 * 1000 },
    { label: "2 tiếng", ms: 2 * 60 * 60 * 1000 },
    { label: "1 tiếng", ms: 60 * 60 * 1000 },
    { label: "10 phút", ms: 10 * 60 * 1000 },
];

export async function ensureTaskChannel(): Promise<void> {
    if (Platform.OS !== "android") return;

    const channel: AndroidChannel = {
        id: TASK_CHANNEL_ID,
        name: "Nhắc nhở công việc",
        description: "Thông báo nhắc nhở lịch hẹn và công việc",
        importance: AndroidImportance.HIGH,
        sound: "default",
        vibration: true,
    };

    await notifee.createChannel(channel);
}

function formatReminderMessage(
    title: string,
    contactName: string | undefined,
    label: string
): { title: string; body: string } {
    const displayTitle = title?.trim() || "Công việc";
    const contactPart = contactName ? ` với ${contactName}` : "";
    return {
        title: `Nhắc nhở: ${displayTitle}`,
        body: `Còn ${label}${contactPart}`,
    };
}

function parseTaskTime(timeStr: string): Date | null {
    if (!timeStr) return null;

    // Try parsing "YYYY-MM-DDTHH:mm" or "YYYY-MM-DD HH:mm:ss"
    const normalized = timeStr.trim().replace(" ", "T");
    const date = new Date(normalized);

    if (isNaN(date.getTime())) {
        // Try with seconds
        const withSeconds = normalized.includes(":") && !normalized.includes("T")
            ? normalized
            : normalized;
        const date2 = new Date(withSeconds);
        if (isNaN(date2.getTime())) return null;
        return date2;
    }

    return date;
}

export async function scheduleTaskReminders(
    task: TaskReminderData,
    taskTimeStr: string
): Promise<ScheduledReminder[]> {
    console.log("[TaskReminder] === scheduleTaskReminders called ===");
    console.log("[TaskReminder] Task:", JSON.stringify(task));
    console.log("[TaskReminder] Task time string:", taskTimeStr);

    const taskTime = parseTaskTime(taskTimeStr);
    if (!taskTime) {
        console.warn("[TaskReminder] Invalid task time:", taskTimeStr);
        return [];
    }

    console.log("[TaskReminder] Parsed task time:", taskTime.toISOString());

    const now = Date.now();
    const scheduled: ScheduledReminder[] = [];

    await ensureTaskChannel();

    for (const interval of REMINDER_INTERVALS_MS) {
        const triggerTime = taskTime.getTime() - interval.ms;

        console.log(`[TaskReminder] Checking reminder "${interval.label}":`);
        console.log(`  - Task time: ${taskTime.toISOString()}`);
        console.log(`  - Trigger time: ${new Date(triggerTime).toISOString()}`);
        console.log(`  - Current time: ${new Date().toISOString()}`);
        console.log(`  - Is past: ${triggerTime <= now}`);

        // Skip if trigger time is in the past
        if (triggerTime <= now) {
            console.log(`[TaskReminder] Skipping "${interval.label}" - already passed`);
            continue;
        }

        const notificationId = `${task.taskId}_${interval.ms}`;
        const { title, body } = formatReminderMessage(
            task.title,
            task.contactName,
            interval.label
        );

        const trigger: TimestampTrigger = {
            type: TriggerType.TIMESTAMP,
            timestamp: triggerTime,
        };

        try {
            await notifee.createTriggerNotification(
                {
                    id: notificationId,
                    title,
                    body,
                    data: {
                        type: "TASK_REMINDER",
                        taskId: String(task.taskId),
                        contactId: task.contactId ? String(task.contactId) : "",
                    },
                    android: {
                        channelId: TASK_CHANNEL_ID,
                        importance: AndroidImportance.HIGH,
                        smallIcon: APP_NOTIFICATION_ICON,
                        largeIcon: APP_LARGE_ICON,
                        color: APP_NOTIFICATION_COLOR,
                        pressAction: {
                            id: "default",
                        },
                        sound: "default",
                    },
                },
                trigger
            );

            scheduled.push({
                id: notificationId,
                taskId: task.taskId,
                triggerTime,
                notificationId,
            });

            console.log(
                `[TaskReminder] Scheduled "${interval.label}" for task ${task.taskId} at ${new Date(triggerTime).toLocaleString()}`
            );
        } catch (error) {
            console.error(`[TaskReminder] Failed to schedule "${interval.label}":`, error);
        }
    }

    console.log("[TaskReminder] === scheduleTaskReminders completed ===");
    console.log("[TaskReminder] Total scheduled:", scheduled.length);
    scheduled.forEach(r => {
        console.log(`  - ${r.id}: ${new Date(r.triggerTime).toLocaleString()}`);
    });

    return scheduled;
}

export async function cancelTaskReminders(taskId: number): Promise<void> {
    for (const interval of REMINDER_INTERVALS_MS) {
        const notificationId = `${taskId}_${interval.ms}`;
        try {
            await notifee.cancelNotification(notificationId);
            console.log(`[TaskReminder] Cancelled notification ${notificationId}`);
        } catch (error) {
            // Notification might not exist, ignore
        }
    }
}

export async function cancelAllTaskReminders(): Promise<void> {
    try {
        await notifee.cancelAllNotifications();
        console.log("[TaskReminder] Cancelled all notifications");
    } catch (error) {
        console.error("[TaskReminder] Failed to cancel all notifications:", error);
    }
}

export async function rescheduleAllTaskReminders(
    tasks: Array<TaskReminderData & { time: string }>
): Promise<void> {
    console.log(`[TaskReminder] Rescheduling ${tasks.length} tasks`);

    // Cancel all first
    await cancelAllTaskReminders();

    // Reschedule each task
    for (const task of tasks) {
        if (!task.time) continue;

        const taskTime = parseTaskTime(task.time);
        if (!taskTime || taskTime.getTime() <= Date.now()) continue;

        await scheduleTaskReminders(
            {
                taskId: task.taskId,
                title: task.title,
                description: task.description,
                contactName: task.contactName,
                contactId: task.contactId,
            },
            task.time
        );
    }
}

export async function getScheduledTaskReminders(): Promise<string[]> {
    try {
        const triggers = await notifee.getTriggerNotificationIds();
        return triggers.filter((id) => id.includes("_"));
    } catch (error) {
        console.error("[TaskReminder] Failed to get scheduled notifications:", error);
        return [];
    }
}

export async function displayImmediateTaskNotification(
    task: TaskReminderData,
    message: string
): Promise<void> {
    await ensureTaskChannel();

    await notifee.displayNotification({
        title: `Nhắc nhở: ${task.title || "Công việc"}`,
        body: message,
        data: {
            type: "TASK_REMINDER",
            taskId: String(task.taskId),
            contactId: task.contactId ? String(task.contactId) : "",
        },
        android: {
            channelId: TASK_CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            smallIcon: APP_NOTIFICATION_ICON,
            largeIcon: APP_LARGE_ICON,
            color: APP_NOTIFICATION_COLOR,
            pressAction: {
                id: "default",
            },
            sound: "default",
        },
    });
}
