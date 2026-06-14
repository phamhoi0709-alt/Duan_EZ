type Listener = (evt: any) => void;
type StatusListener = (status: number) => void;

class ChatSocket {
    private ws: WebSocket | null = null;
    private url: string | null = null;

    private listeners = new Set<Listener>();
    private statusListeners = new Set<StatusListener>();

    private manualClose = false;
    private retry = 0;
    private retryTimer: any = null;

    public status: number = WebSocket.CLOSED;

    private setStatus(next: number) {
        this.status = next;
        for (const fn of this.statusListeners) fn(next);
    }

    private clearRetryTimer() {
        if (this.retryTimer) {
            clearTimeout(this.retryTimer);
            this.retryTimer = null;
        }
    }

    async connect(url: string) {
        // đã connect / connecting với đúng url thì thôi
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            this.setStatus(this.ws.readyState);
            this.url = url;
            return;
        }

        this.url = url;
        this.manualClose = false;
        this.clearRetryTimer();

        const ws = new WebSocket(url);
        this.ws = ws;
        this.setStatus(ws.readyState);

        ws.onopen = () => {
            this.retry = 0;
            this.setStatus(WebSocket.OPEN);
        };

        ws.onerror = () => {
            // để onclose xử lý retry
        };

        ws.onmessage = (ev) => {
            let data: any = null;
            try {
                data = JSON.parse(ev.data);
            } catch {
                return;
            }
            for (const fn of this.listeners) fn(data);
        };

        ws.onclose = () => {
            this.ws = null;
            this.setStatus(WebSocket.CLOSED);

            if (this.manualClose) return;
            if (!this.url) return;

            // exponential backoff
            this.retry += 1;
            const delay = Math.min(8000, 500 * Math.pow(2, this.retry - 1));

            this.clearRetryTimer();
            this.retryTimer = setTimeout(() => {
                // connect lại bằng url mới nhất
                if (!this.manualClose && this.url) {
                    this.connect(this.url).catch(() => { });
                }
            }, delay);
        };
    }

    disconnect() {
        this.manualClose = true;
        this.clearRetryTimer();

        try {
            this.ws?.close();
        } catch { }
        this.ws = null;
        this.setStatus(WebSocket.CLOSED);
    }

    send(payload: any): boolean {
        const ws = this.ws;
        if (!ws || ws.readyState !== WebSocket.OPEN) return false;

        try {
            ws.send(JSON.stringify(payload));
            return true;
        } catch {
            return false;
        }
    }

    subscribe(fn: Listener): () => void {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    subscribeStatus(fn: StatusListener): () => void {
        this.statusListeners.add(fn);

        fn(this.status);
        return () => this.statusListeners.delete(fn);
    }
}

export const chatSocket = new ChatSocket();
