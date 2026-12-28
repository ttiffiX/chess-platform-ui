import {useCallback, useEffect, useRef, useState} from 'react';

import {useToast} from '../../../shared/notifications/hooks/useToast';
import {getGame} from '../services/gameApi';
import {getApiErrorCode, getErrorMessage} from '../utils/apiError';
import {parseFen} from '../utils/fen';
import {
    mergeGameEventResponse,
    mergeGameResponse,
    mergeGameUpdateResponse,
} from '../utils/gameState';
import {useGameSocket} from './useGameSocket';

import type {GameResponse, GameSocketMessage} from '../types/game';

// Backend trả mã này khi phòng không còn tồn tại.
const GAME_NOT_FOUND_CODE = 2001;

interface LoadState {
    gameId: string | null;
    game: GameResponse | null;
    error: string | null;
}

/** Tải ván cờ qua REST và giữ nó đồng bộ qua WebSocket. */
export const useLiveGame = (
    gameId: string | undefined,
    accessToken: string | null,
) => {
    const {showError} = useToast();

    const [loadState, setLoadState] = useState<LoadState>({
        gameId: null,
        game: null,
        error: null,
    });

    // Chỉ dùng dữ liệu thuộc về ván đang có trên URL.
    const isCurrentGame =
        gameId !== undefined && loadState.gameId === gameId;

    const game = isCurrentGame ? loadState.game : null;

    const error = !gameId
        ? 'Invalid game ID.'
        : isCurrentGame
            ? loadState.error
            : null;

    const isLoading = Boolean(gameId) && !isCurrentGame;

    useEffect(() => {
        if (!gameId) {
            return;
        }

        let cancelled = false;

        void getGame(gameId)
            .then((loadedGame) => {
                if (!cancelled) {
                    setLoadState({gameId, game: loadedGame, error: null});
                }
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setLoadState({
                        gameId,
                        game: null,
                        error: getErrorMessage(err),
                    });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [gameId]);

    const updateGame = useCallback((
        updater: (current: GameResponse) => GameResponse,
    ) => {
        setLoadState((current) => {
            if (current.gameId !== gameId || !current.game) {
                return current;
            }

            return {...current, game: updater(current.game)};
        });
    }, [gameId]);

    const handleGameMessage = useCallback((message: GameSocketMessage) => {
        updateGame((current) =>
            'historyItems' in message
                ? mergeGameUpdateResponse(current, message)
                : mergeGameEventResponse(current, message),
        );
    }, [updateGame]);

    const {error: socketError, claimTimeout, ...socket} = useGameSocket({
        gameId: gameId ?? null,
        enabled: Boolean(
            game &&
            game.gameResult.status === 'IN_PROGRESS' &&
            accessToken,
        ),
        onGameMessage: handleGameMessage,
    });

    const {isConnected} = socket;

    // Đồng bộ lại qua REST sau mỗi lần kết nối.
    // stateVersion ngăn response cũ ghi đè state mới hơn từ WebSocket.
    useEffect(() => {
        if (!isConnected || !gameId) {
            return;
        }

        let cancelled = false;

        void getGame(gameId)
            .then((latest) => {
                if (!cancelled) {
                    updateGame((current) =>
                        mergeGameResponse(current, latest),
                    );
                }
            })
            .catch((err: unknown) => {
                if (
                    cancelled ||
                    getApiErrorCode(err) !== GAME_NOT_FOUND_CODE
                ) {
                    return;
                }

                // Backend đã restart hoặc room không còn tồn tại.
                setLoadState({
                    gameId,
                    game: null,
                    error: getErrorMessage(err),
                });
            });

        return () => {
            cancelled = true;
        };
    }, [isConnected, gameId, updateGame]);

    useEffect(() => {
        if (socketError) {
            showError(socketError.message);
        }
    }, [socketError, showError]);

    // Chỉ gửi một yêu cầu hết giờ cho mỗi lượt.
    const timeoutRequestRef = useRef<string | null>(null);

    const timeoutTurnKey =
        game && game.turnStartTimeEpochMs !== null
            ? [
                game.gameId,
                game.turnStartTimeEpochMs,
                parseFen(game.fen).currentTurn,
            ].join(':')
            : null;

    const handleClockExpired = useCallback((): boolean => {
        if (!timeoutTurnKey) {
            return false;
        }

        if (timeoutRequestRef.current === timeoutTurnKey) {
            return true;
        }

        const sent = claimTimeout();

        if (sent) {
            timeoutRequestRef.current = timeoutTurnKey;
        }

        return sent;
    }, [claimTimeout, timeoutTurnKey]);

    return {
        game,
        error,
        isLoading,
        socketError,
        handleClockExpired,
        ...socket,
    };
};
