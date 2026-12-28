import {TickerStrategy} from '@stomp/stompjs';

/**
 * Hợp đồng heartbeat STOMP với backend, dùng chung cho mọi socket.
 * Server đóng kết nối nếu khoảng 30 giây không nhận được gì.
 */
export const STOMP_HEARTBEAT = {
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    // Web Worker để tab ẩn vẫn gửi đúng nhịp (timer thường bị trình duyệt làm chậm).
    heartbeatStrategy: TickerStrategy.Worker,
};

export interface WebSocketApplicationError {
    errorCode: number | null;
    message: string;
}

export const parseWebSocketError = (
    body: string,
): WebSocketApplicationError | null => {
    try {
        const data: unknown = JSON.parse(body);

        if (
            typeof data !== 'object' ||
            data === null ||
            Array.isArray(data)
        ) {
            return null;
        }

        const response = data as Record<string, unknown>;

        if (
            response.success !== false ||
            typeof response.message !== 'string'
        ) {
            return null;
        }

        return {
            errorCode:
                typeof response.errorCode === 'number'
                    ? response.errorCode
                    : null,
            message: response.message,
        };
    } catch {
        return null;
    }
};