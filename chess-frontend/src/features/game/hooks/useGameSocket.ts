import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import type {Client} from '@stomp/stompjs';

import type {
    GameSocketMessage,
    PieceColor,
    PieceType,
} from '../types/game';

import type {
    WebSocketApplicationError,
} from '../../../utils/websocket';

import {
    createGameSocket,
    sendGameAction,
    sendGameMove,
    type GameAction,
} from '../services/gameSocket';

interface UseGameSocketParams {
    gameId: string | null;
    enabled: boolean;
    onGameMessage: (message: GameSocketMessage) => void;
}

export type GameSocketError =
    | {
    type: 'connection';
    message: string;
}
    | {
    type: 'application';
    errorCode: number | null;
    message: string;
};

/** Mốc (theo performance.now()) người vắng mặt bị xử thua, theo từng màu. */
export type ForfeitDeadlines = Partial<Record<PieceColor, number>>;

interface UseGameSocketResult {
    forfeitDeadlines: ForfeitDeadlines;
    isConnected: boolean;
    error: GameSocketError | null;

    sendMove: (
        from: string,
        to: string,
        promotionType?: PieceType,
    ) => boolean;

    offerDraw: () => boolean;
    acceptDraw: () => boolean;
    declineDraw: () => boolean;
    resign: () => boolean;
    claimTimeout: () => boolean;
}

interface GameSocketState {
    gameId: string | null;
    isConnected: boolean;
    error: GameSocketError | null;
}

export const useGameSocket = ({
                                  gameId,
                                  enabled,
                                  onGameMessage,
                              }: UseGameSocketParams): UseGameSocketResult => {
    const [socketState, setSocketState] =
        useState<GameSocketState>({
            gameId: null,
            isConnected: false,
            error: null,
        });

    const [presence, setPresence] = useState<{
        gameId: string | null;
        deadlines: ForfeitDeadlines;
    }>({gameId: null, deadlines: {}});

    const clientRef = useRef<Client | null>(null);
    const onGameMessageRef = useRef(onGameMessage);

    useEffect(() => {
        onGameMessageRef.current = onGameMessage;
    }, [onGameMessage]);

    const clearSocketError = useCallback(() => {
        setSocketState((current) => {
            if (current.gameId !== gameId) {
                return current;
            }

            return {
                ...current,
                error: null,
            };
        });
    }, [gameId]);

    // Chỉ ghi nhận một lỗi kết nối cho đến khi reconnect thành công.
    const setConnectionError = useCallback((message: string) => {
        setSocketState((current) => {
            if (
                current.gameId === gameId &&
                current.error?.type === 'connection'
            ) {
                return current;
            }

            return {
                gameId,
                isConnected:
                    current.gameId === gameId
                        ? current.isConnected
                        : false,
                error: {
                    type: 'connection',
                    message,
                },
            };
        });
    }, [gameId]);

    useEffect(() => {
        if (!enabled || !gameId) {
            return;
        }

        let active = true;

        const client = createGameSocket({
            gameId,
            handlers: {
                onConnected: () => {
                    if (!active) return;

                    // Có thể đã lỡ tin "quay lại" trong lúc mất kết nối.
                    setPresence({gameId, deadlines: {}});

                    setSocketState({
                        gameId,
                        isConnected: true,
                        error: null,
                    });
                },

                onPresence: ({color, forfeitInMs}) => {
                    if (!active) return;

                    const deadline = forfeitInMs === null
                        ? undefined
                        : performance.now() + forfeitInMs;

                    setPresence((current) => ({
                        gameId,
                        deadlines: {
                            ...(current.gameId === gameId ? current.deadlines : {}),
                            [color]: deadline,
                        },
                    }));
                },

                onGameMessage: (message) => {
                    if (!active) return;

                    onGameMessageRef.current(message);
                },

                onApplicationError: (
                    error: WebSocketApplicationError,
                ) => {
                    if (!active) return;

                    setSocketState((current) => ({
                        gameId,
                        isConnected:
                            current.gameId === gameId
                                ? current.isConnected
                                : false,
                        error: {
                            type: 'application',
                            errorCode: error.errorCode,
                            message: error.message,
                        },
                    }));
                },

                onDisconnected: () => {
                    if (!active) return;

                    setSocketState((current) => {
                        // Chỉ thông báo khi kết nối thực sự chuyển
                        // từ connected sang disconnected.
                        if (
                            current.gameId !== gameId ||
                            !current.isConnected
                        ) {
                            return current;
                        }

                        return {
                            ...current,
                            isConnected: false,
                            error:
                                current.error?.type === 'connection'
                                    ? current.error
                                    : {
                                        type: 'connection',
                                        message: 'Connection interrupted. Reconnecting...',
                                    },
                        };
                    });
                },
            },
        });

        clientRef.current = client;
        void client.activate();

        return () => {
            active = false;

            if (clientRef.current === client) {
                clientRef.current = null;
            }

            void client.deactivate();
        };
    }, [
        enabled,
        gameId,
    ]);

    const sendMove = useCallback((
        from: string,
        to: string,
        promotionType?: PieceType,
    ): boolean => {
        const client = clientRef.current;

        // Khi đang mất kết nối, không tạo thêm lỗi "Failed to send".
        // Lỗi kết nối đã được thông báo ở onDisconnected.
        if (!client?.connected || !gameId) {
            return false;
        }

        try {
            clearSocketError();

            sendGameMove(
                client,
                gameId,
                from,
                to,
                promotionType,
            );

            return true;
        } catch (error) {
            console.warn('Unable to publish game move:', error);

            setConnectionError(
                'Unable to send your move. Please try again.',
            );

            return false;
        }
    }, [
        gameId,
        clearSocketError,
        setConnectionError,
    ]);

    const sendAction = useCallback((
        action: GameAction,
    ): boolean => {
        const client = clientRef.current;

        if (!client?.connected || !gameId) {
            return false;
        }

        try {
            clearSocketError();

            sendGameAction(client, gameId, action);

            return true;
        } catch (error) {
            console.warn('Unable to publish game action:', error);

            setConnectionError(
                'Unable to send your action. Please try again.',
            );

            return false;
        }
    }, [
        gameId,
        clearSocketError,
        setConnectionError,
    ]);

    const offerDraw = useCallback(
        () => sendAction('offerDraw'),
        [sendAction],
    );

    const acceptDraw = useCallback(
        () => sendAction('acceptDraw'),
        [sendAction],
    );

    const declineDraw = useCallback(
        () => sendAction('declineDraw'),
        [sendAction],
    );

    const resign = useCallback(
        () => sendAction('resign'),
        [sendAction],
    );

    const claimTimeout = useCallback(
        () => sendAction('claimTimeout'),
        [sendAction],
    );

    const isCurrentGame =
        enabled &&
        gameId !== null &&
        socketState.gameId === gameId;

    return {
        forfeitDeadlines:
            isCurrentGame && presence.gameId === gameId
                ? presence.deadlines
                : {},
        isConnected: isCurrentGame && socketState.isConnected,
        error: isCurrentGame ? socketState.error : null,
        sendMove,
        offerDraw,
        acceptDraw,
        declineDraw,
        resign,
        claimTimeout,
    };
};