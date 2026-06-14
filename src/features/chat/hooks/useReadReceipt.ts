// mark read
import * as React from "react";
export function useReadReceipt(args: {
    enabled: boolean;
    latestMessageId: number;
    sendRead: (lastReadMessageId: number) => void | Promise<void>;
    bottomOffsetThreshold?: number;
    debounceMs?: number;
    initialLastReadId?: number;
}) {
    const {
        enabled,
        latestMessageId,
        sendRead,
        bottomOffsetThreshold = 40,
        debounceMs = 350,
        initialLastReadId = 0,
    } = args;

    const isAtBottomRef = React.useRef(true);
    const lastSentRef = React.useRef<number>(initialLastReadId || 0);
    const debounceTimerRef = React.useRef<any>(null);
    React.useEffect(() => {
        if (initialLastReadId && initialLastReadId > lastSentRef.current) {
            lastSentRef.current = initialLastReadId;
        }
    }, [initialLastReadId]);

    const clearTimer = React.useCallback(() => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
    }, []);

    const flushRead = React.useCallback(
        (force = false) => {
            if (!enabled) return;
            if (!latestMessageId) return;

            if (!force && !isAtBottomRef.current) return;

            // only send if progressed
            if (latestMessageId <= lastSentRef.current) return;

            clearTimer();
            debounceTimerRef.current = setTimeout(() => {
                if (!force && !isAtBottomRef.current) return;
                if (latestMessageId <= lastSentRef.current) return;

                lastSentRef.current = latestMessageId;
                try {
                    void sendRead(latestMessageId);
                } catch {
                }
            }, debounceMs);
        },
        [enabled, latestMessageId, sendRead, debounceMs, clearTimer]
    );

    React.useEffect(() => {
        return () => clearTimer();
    }, [clearTimer]);
    const onScroll = React.useCallback(
        (e: any) => {
            const y = e?.nativeEvent?.contentOffset?.y ?? 0;
            const atBottom = y <= bottomOffsetThreshold;

            const prev = isAtBottomRef.current;
            isAtBottomRef.current = atBottom;
            if (!prev && atBottom) {
                flushRead(false);
            }
        },
        [bottomOffsetThreshold, flushRead]
    );
    React.useEffect(() => {
        if (!enabled) return;
        if (!latestMessageId) return;

        if (isAtBottomRef.current) {
            flushRead(false);
        }
    }, [enabled, latestMessageId, flushRead]);

    const forceMarkRead = React.useCallback(() => flushRead(true), [flushRead]);

    return {
        onScroll,
        forceMarkRead,
        isAtBottomRef,
        lastSentRef,
    };
}
