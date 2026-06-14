import { useCallback, useEffect } from "react";
import { AppState, AppStateStatus } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    scheduleTaskReminders,
    cancelTaskReminders,
    cancelAllTaskReminders,
    rescheduleAllTaskReminders,
    type TaskReminderData,
    type ScheduledReminder,
} from "./taskReminder.service";

const REMINDERS_STORAGE_KEY = "TASK_REMINDERS_CACHE";

export interface StoredTaskReminder {
    taskId: number;
    title: string;
    description: string;
    contactName?: string;
    contactId?: number;
    time: string;
}

export interface ServerTask {
    id: number;
    contactId: number;
    email: string | null;
    title: string | null;
    description: string;
    time: string;
    status: string;
    contactName?: string;
}

async function saveRemindersToStorage(
    reminders: StoredTaskReminder[]
): Promise<void> {
    try {
        await AsyncStorage.setItem(
            REMINDERS_STORAGE_KEY,
            JSON.stringify(reminders)
        );
        console.log(
            `[useTaskReminder] Saved ${reminders.length} reminders to storage`
        );
    } catch (error) {
        console.error("[useTaskReminder] Failed to save reminders:", error);
    }
}

async function loadRemindersFromStorage(): Promise<StoredTaskReminder[]> {
    try {
        const data = await AsyncStorage.getItem(REMINDERS_STORAGE_KEY);
        if (data) {
            return JSON.parse(data) as StoredTaskReminder[];
        }
    } catch (error) {
        console.error("[useTaskReminder] Failed to load reminders:", error);
    }
    return [];
}

export function useTaskReminder() {
    const schedule = useCallback(
        async (
            task: TaskReminderData,
            taskTime: string
        ): Promise<ScheduledReminder[]> => {
            console.log(
                `[useTaskReminder] Scheduling reminders for task ${task.taskId}`
            );

            // Save to local storage for persistence
            const storedReminders = await loadRemindersFromStorage();
            const newReminder: StoredTaskReminder = {
                taskId: task.taskId,
                title: task.title,
                description: task.description,
                contactName: task.contactName,
                contactId: task.contactId,
                time: taskTime,
            };

            // Remove old reminders for this task if exists
            const filtered = storedReminders.filter(
                (r) => r.taskId !== task.taskId
            );
            await saveRemindersToStorage([...filtered, newReminder]);

            // Schedule notifications
            return await scheduleTaskReminders(task, taskTime);
        },
        []
    );

    const cancel = useCallback(async (taskId: number): Promise<void> => {
        console.log(`[useTaskReminder] Cancelling reminders for task ${taskId}`);

        // Remove from storage
        const storedReminders = await loadRemindersFromStorage();
        const filtered = storedReminders.filter((r) => r.taskId !== taskId);
        await saveRemindersToStorage(filtered);

        // Cancel notifications
        await cancelTaskReminders(taskId);
    }, []);

    const cancelAll = useCallback(async (): Promise<void> => {
        console.log("[useTaskReminder] Cancelling all reminders");

        // Clear storage
        await saveRemindersToStorage([]);

        // Cancel all notifications
        await cancelAllTaskReminders();
    }, []);

    const rescheduleAll = useCallback(async (): Promise<void> => {
        console.log("[useTaskReminder] Rescheduling all reminders");

        const storedReminders = await loadRemindersFromStorage();

        if (storedReminders.length === 0) {
            console.log("[useTaskReminder] No reminders to reschedule");
            return;
        }

        await rescheduleAllTaskReminders(storedReminders);
    }, []);

    // Sync tasks from server (called when fetching tasks)
    const syncFromServer = useCallback(async (serverTasks: ServerTask[]): Promise<void> => {
        console.log(`[useTaskReminder] === SYNC FROM SERVER ===`);
        console.log(`[useTaskReminder] Received ${serverTasks.length} tasks from server`);
        
        if (serverTasks.length === 0) {
            console.log(`[useTaskReminder] No tasks to sync`);
            return;
        }
        
        const storedReminders = await loadRemindersFromStorage();
        const storedTaskIds = new Set(storedReminders.map(r => r.taskId));
        
        console.log(`[useTaskReminder] Already have ${storedTaskIds.size} tasks in storage`);
        
        let newRemindersCount = 0;
        
        for (const task of serverTasks) {
            console.log(`[useTaskReminder] Checking task ${task.id}: "${task.title}" at ${task.time}`);
            
            // Skip if already in storage
            if (storedTaskIds.has(task.id)) {
                console.log(`[useTaskReminder] Task ${task.id} already in storage, skipping`);
                continue;
            }
            
            // Skip past tasks
            const taskTime = new Date(task.time);
            const isPast = taskTime.getTime() <= Date.now();
            console.log(`[useTaskReminder] Task ${task.id} time: ${taskTime.toISOString()}, isPast: ${isPast}`);
            
            if (isPast) {
                console.log(`[useTaskReminder] Task ${task.id} is in the past, skipping`);
                continue;
            }
            
            // Add new reminder
            const newReminder: StoredTaskReminder = {
                taskId: task.id,
                title: task.title || "Công việc",
                description: task.description?.replace(/<[^>]*>/g, "") || "",
                contactName: task.contactName,
                contactId: task.contactId,
                time: task.time,
            };
            
            storedReminders.push(newReminder);
            storedTaskIds.add(task.id);
            newRemindersCount++;
            
            console.log(`[useTaskReminder] Scheduling notification for task ${task.id}`);
            
            // Schedule notification
            await scheduleTaskReminders(
                {
                    taskId: task.id,
                    title: task.title || "Công việc",
                    description: task.description?.replace(/<[^>]*>/g, "") || "",
                    contactName: task.contactName,
                    contactId: task.contactId,
                },
                task.time
            );
        }
        
        if (newRemindersCount > 0) {
            await saveRemindersToStorage(storedReminders);
            console.log(`[useTaskReminder] Synced ${newRemindersCount} new tasks successfully`);
        } else {
            console.log(`[useTaskReminder] No new tasks to sync`);
        }
    }, []);

    const updateReminder = useCallback(
        async (
            task: TaskReminderData,
            newTime: string
        ): Promise<ScheduledReminder[]> => {
            console.log(
                `[useTaskReminder] Updating reminders for task ${task.taskId} to new time`
            );

            // Cancel existing reminders first
            await cancelTaskReminders(task.taskId);

            // Update storage
            const storedReminders = await loadRemindersFromStorage();
            const filtered = storedReminders.filter(
                (r) => r.taskId !== task.taskId
            );
            const updatedReminder: StoredTaskReminder = {
                taskId: task.taskId,
                title: task.title,
                description: task.description,
                contactName: task.contactName,
                contactId: task.contactId,
                time: newTime,
            };
            await saveRemindersToStorage([...filtered, updatedReminder]);

            // Schedule new reminders
            return await scheduleTaskReminders(task, newTime);
        },
        []
    );

    // Restore reminders when app comes to foreground
    // This handles cases where notifications were cleared by the system
    useEffect(() => {
        const handleAppStateChange = (nextState: AppStateStatus) => {
            if (nextState === "active") {
                console.log(
                    "[useTaskReminder] App became active, checking reminders..."
                );
                rescheduleAll();
            }
        };

        const subscription = AppState.addEventListener(
            "change",
            handleAppStateChange
        );

        // Initial reschedule on mount
        rescheduleAll();

        return () => {
            subscription.remove();
        };
    }, [rescheduleAll]);

    return {
        schedule,
        cancel,
        cancelAll,
        rescheduleAll,
        updateReminder,
        syncFromServer,
    };
}
