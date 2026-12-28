export const getErrorMessage = (error: unknown): string => {
    if (
        typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof error.message === 'string'
    ) {
        return error.message;
    }

    return 'Unable to load this game. Please try again.';
};

export const getApiErrorCode = (error: unknown): number | null => {
    if (typeof error !== 'object' || error === null) {
        return null;
    }

    const record = error as {
        errorCode?: unknown;
        response?: { data?: { errorCode?: unknown } };
    };

    const code = record.errorCode ?? record.response?.data?.errorCode;

    return typeof code === 'number' ? code : null;
};
