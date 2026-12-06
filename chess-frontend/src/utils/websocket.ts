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