import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import {Link, useParams} from 'react-router-dom';

import {useAuth} from '../../auth/hooks/useAuth';
import {getGame} from '../services/gameApi';

import {useGameSocket} from '../hooks/useGameSocket';

import {AppHeader} from '../../../components/layout/AppHeader';
import {useToast} from '../../../shared/notifications/hooks/useToast';

import {ChessBoard} from '../components/ChessBoard';
import {GamePlayerCard} from '../components/GamePlayerCard';
import {MoveHistoryPanel} from '../components/MoveHistoryPanel';
import {GameClock} from '../components/GameClock';

import {getGameResultDescription} from '../utils/gameResult';

import {
    getMaterialAdvantage,
    getPiecesCapturedBy,
} from '../utils/materialScore';

import {
    createGameViewState,
    mergeGameEventResponse,
    mergeGameResponse,
    mergeGameUpdateResponse,
} from '../utils/gameState';

import {parseFen} from '../utils/fen';

import type {
    GameResponse,
    GameSocketMessage,
    PieceColor,
} from '../types/game';

interface GamePageLoadState {
    gameId: string | null;
    game: GameResponse | null;
    error: string | null;
}

interface GameReviewState {
    gameId: string | null;
    moveIndex: number | null;
}

const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
        return error.message;
    }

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

const getApiErrorCode = (error: unknown): number | null => {
    if (
        typeof error !== 'object' ||
        error === null
    ) {
        return null;
    }

    const record = error as Record<string, unknown>;

    if (typeof record.errorCode === 'number') {
        return record.errorCode;
    }

    const response = record.response;

    if (
        typeof response === 'object' &&
        response !== null
    ) {
        const data = (response as Record<string, unknown>).data;

        if (
            typeof data === 'object' &&
            data !== null &&
            typeof (data as Record<string, unknown>).errorCode === 'number'
        ) {
            return (data as Record<string, unknown>).errorCode as number;
        }
    }

    return null;
};

export const GamePage: React.FC = () => {
    const {gameId} = useParams<{ gameId: string }>();

    const {user, logout, accessToken} = useAuth();
    const {showError} = useToast();

    // -------------------------------------------------------------------------
    // Page state
    // -------------------------------------------------------------------------

    const [loadState, setLoadState] = useState<GamePageLoadState>({
        gameId: null,
        game: null,
        error: null,
    });

    // Review state belongs to a specific game.
    // Opening another game automatically resets the review position.
    const [reviewState, setReviewState] = useState<GameReviewState>({
        gameId: null,
        moveIndex: null,
    });

    // Store the result key that the user has dismissed.
    const [dismissedResultKey, setDismissedResultKey] =
        useState<string | null>(null);

    // Prevent duplicate timeout requests for the same turn.
    const timeoutRequestRef = useRef<string | null>(null);

    // Only use data belonging to the game currently in the URL.
    const isCurrentGame =
        gameId !== undefined &&
        loadState.gameId === gameId;

    const game = isCurrentGame
        ? loadState.game
        : null;

    const error = !gameId
        ? 'Invalid game ID.'
        : isCurrentGame
            ? loadState.error
            : null;

    const isLoading =
        Boolean(gameId) &&
        !isCurrentGame;

    const reviewMoveIndex =
        reviewState.gameId === gameId
            ? reviewState.moveIndex
            : null;

    // -------------------------------------------------------------------------
    // Game state updater
    // -------------------------------------------------------------------------

    const updateGame = useCallback((
        updater: (
            currentGame: GameResponse | null,
        ) => GameResponse | null,
    ) => {
        if (!gameId) {
            return;
        }

        setLoadState((currentState) => {
            const belongsToCurrentGame =
                currentState.gameId === gameId;

            return {
                gameId,
                game: updater(
                    belongsToCurrentGame
                        ? currentState.game
                        : null,
                ),
                error: belongsToCurrentGame
                    ? currentState.error
                    : null,
            };
        });
    }, [gameId]);

    // -------------------------------------------------------------------------
    // Initial game loading
    // -------------------------------------------------------------------------

    useEffect(() => {
        if (!gameId) {
            return;
        }

        let cancelled = false;

        const loadGame = async () => {
            try {
                const gameState = await getGame(gameId);

                if (!cancelled) {
                    setLoadState({
                        gameId,
                        game: gameState,
                        error: null,
                    });
                }
            } catch (err) {
                if (!cancelled) {
                    setLoadState({
                        gameId,
                        game: null,
                        error: getErrorMessage(err),
                    });
                }
            }
        };

        void loadGame();

        return () => {
            cancelled = true;
        };
    }, [gameId]);

    // -------------------------------------------------------------------------
    // Game state handlers
    // -------------------------------------------------------------------------

    // REST always returns the complete GameResponse.
    // Accept only newer states and newer clock snapshots.
    const handleRestGameState = useCallback((
        nextState: GameResponse,
    ) => {
        updateGame((currentGame) =>
            mergeGameResponse(currentGame, nextState),
        );
    }, [updateGame]);

    // WebSocket can return GameUpdateResponse or GameEventResponse.
    const handleGameMessage = useCallback((
        message: GameSocketMessage,
    ) => {
        updateGame((currentGame) => {
            if (!currentGame) {
                return currentGame;
            }

            if ('historyItems' in message) {
                return mergeGameUpdateResponse(
                    currentGame,
                    message,
                );
            }

            return mergeGameEventResponse(
                currentGame,
                message,
            );
        });
    }, [updateGame]);

    // -------------------------------------------------------------------------
    // WebSocket
    // -------------------------------------------------------------------------

    const {
        isConnected,
        error: socketError,
        sendMove,
        offerDraw,
        acceptDraw,
        declineDraw,
        resign,
        claimTimeout,
    } = useGameSocket({
        gameId: gameId ?? null,
        enabled: Boolean(
            game &&
            game.gameId === gameId &&
            game.gameResult.status === 'IN_PROGRESS' &&
            accessToken
        ),
        onGameMessage: handleGameMessage,
    });

    // Resync from REST after initial connection and every reconnect.
    // stateVersion prevents an older REST response from overwriting
    // a newer state already received through WebSocket.
    useEffect(() => {
        if (!isConnected || !gameId) {
            return;
        }

        let cancelled = false;

        void getGame(gameId)
            .then((latestState) => {
                if (!cancelled) {
                    handleRestGameState(latestState);
                }
            })
            .catch((err: unknown) => {
                if (
                    cancelled ||
                    getApiErrorCode(err) !== 2001
                ) {
                    return;
                }

                // Backend đã restart hoặc room không còn tồn tại.
                // Hiển thị trang Unable to open game thay vì tiếp tục
                // giữ bàn cờ cũ trên màn hình.
                setLoadState((currentState) => {
                    if (currentState.gameId !== gameId) {
                        return currentState;
                    }

                    return {
                        gameId,
                        game: null,
                        error: getErrorMessage(err),
                    };
                });
            });

        return () => {
            cancelled = true;
        };
    }, [isConnected, gameId, handleRestGameState]);

    // Show WebSocket errors through the shared toast system.
    useEffect(() => {
        if (!socketError) {
            return;
        }
        showError(socketError.message);
    }, [socketError, showError]);

    // -------------------------------------------------------------------------
    // Game review
    // -------------------------------------------------------------------------

    const handleReviewIndex = useCallback((moveIndex: number) => {
        if (!game) {
            return;
        }

        const latestMoveIndex = game.historyItems.length - 1;

        if (
            !Number.isInteger(moveIndex) ||
            moveIndex < 0 ||
            moveIndex > latestMoveIndex
        ) {
            return;
        }

        // Selecting the latest position means returning to the live game.
        setReviewState({
            gameId: gameId ?? null,
            moveIndex:
                moveIndex === latestMoveIndex
                    ? null
                    : moveIndex,
        });
    }, [game, gameId]);

    const handleReturnToLatest = useCallback(() => {
        setReviewState({
            gameId: gameId ?? null,
            moveIndex: null,
        });
    }, [gameId]);

    // -------------------------------------------------------------------------
    // Timeout handling
    // -------------------------------------------------------------------------

    const timeoutTurnKey =
        game?.turnStartTimeEpochMs === null ||
        game?.turnStartTimeEpochMs === undefined
            ? null
            : [
                game.gameId,
                game.turnStartTimeEpochMs,
                parseFen(game.fen).currentTurn,
            ].join(':');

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

    // -------------------------------------------------------------------------
    // Loading and error states
    // -------------------------------------------------------------------------

    if (isLoading) {
        return (
            <div className="min-h-dvh bg-slate-950 text-white">
                <AppHeader user={user} onLogout={logout}/>

                <main className="
                    flex min-h-[calc(100dvh-4rem)]
                    items-center justify-center
                ">
                    <div className="text-center">
                        <div className="
                            mx-auto h-8 w-8 animate-spin
                            rounded-full border-2 border-slate-600
                            border-t-emerald-300
                        "/>

                        <p className="mt-4 text-sm text-slate-400">
                            Loading game...
                        </p>
                    </div>
                </main>
            </div>
        );
    }

    if (error || !game) {
        return (
            <div className="min-h-dvh bg-slate-950 text-white">
                <AppHeader user={user} onLogout={logout}/>

                <main className="
                    flex min-h-[calc(100dvh-4rem)]
                    items-center justify-center px-4
                ">
                    <div className="
                        w-full max-w-md rounded-2xl
                        border border-slate-800
                        bg-slate-900 p-6 text-center
                    ">
                        <h1 className="text-xl font-bold">
                            Unable to open game
                        </h1>

                        <p className="mt-3 text-sm text-red-300">
                            {error || 'Game data is unavailable.'}
                        </p>

                        <Link
                            to="/home"
                            className="
                                mt-6 inline-flex rounded-xl
                                bg-emerald-300 px-5 py-2.5
                                text-sm font-bold text-slate-950
                                hover:bg-emerald-200
                            "
                        >
                            Back to home
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    // -------------------------------------------------------------------------
    // Current / review position
    // -------------------------------------------------------------------------

    const latestMoveIndex = Math.max(
        0,
        game.historyItems.length - 1,
    );

    const isReviewing = reviewMoveIndex !== null;

    const currentMoveIndex =
        reviewMoveIndex ?? latestMoveIndex;

    // Build the current live state from the latest FEN.
    const liveGame = createGameViewState(
        game,
        latestMoveIndex,
        false,
    );

    // Build the position currently displayed on the board.
    const displayGame = createGameViewState(
        game,
        currentMoveIndex,
        isReviewing,
    );

    // -------------------------------------------------------------------------
    // Player colors
    // -------------------------------------------------------------------------

    const playerColor: PieceColor | null =
        user?.id === game.whitePlayerId
            ? 'WHITE'
            : user?.id === game.blackPlayerId
                ? 'BLACK'
                : null;

    const opponentColor: PieceColor | null =
        playerColor === 'WHITE'
            ? 'BLACK'
            : playerColor === 'BLACK'
                ? 'WHITE'
                : null;

    // -------------------------------------------------------------------------
    // Clocks
    // -------------------------------------------------------------------------

    // Clock always uses the live game, even while reviewing history.
    const playerRemainingMs =
        playerColor === 'WHITE'
            ? game.whiteRemainingMs
            : playerColor === 'BLACK'
                ? game.blackRemainingMs
                : null;

    const opponentRemainingMs =
        opponentColor === 'WHITE'
            ? game.whiteRemainingMs
            : opponentColor === 'BLACK'
                ? game.blackRemainingMs
                : null;

    // -------------------------------------------------------------------------
    // Captured pieces
    // -------------------------------------------------------------------------

    // Captures are calculated from history up to the displayed position.
    const playerCapturedPieces = getPiecesCapturedBy(
        playerColor,
        displayGame.capturedWhitePieces,
        displayGame.capturedBlackPieces,
    );

    const opponentCapturedPieces = getPiecesCapturedBy(
        opponentColor,
        displayGame.capturedWhitePieces,
        displayGame.capturedBlackPieces,
    );

    // -------------------------------------------------------------------------
    // Material advantage
    // -------------------------------------------------------------------------

    const playerMaterialAdvantage = getMaterialAdvantage(
        playerColor,
        displayGame.capturedWhitePieces,
        displayGame.capturedBlackPieces,
    );

    const opponentMaterialAdvantage = getMaterialAdvantage(
        opponentColor,
        displayGame.capturedWhitePieces,
        displayGame.capturedBlackPieces,
    );

    // -------------------------------------------------------------------------
    // Active turn
    // -------------------------------------------------------------------------

    const isGameInProgress =
        game.gameResult.status === 'IN_PROGRESS';

    const isPlayerTurn =
        isGameInProgress &&
        playerColor !== null &&
        liveGame.currentTurn === playerColor;

    const isOpponentTurn =
        isGameInProgress &&
        opponentColor !== null &&
        liveGame.currentTurn === opponentColor;

    // Game actions are unavailable while reviewing history.
    const canUseGameActions =
        isConnected &&
        isGameInProgress &&
        !isReviewing &&
        playerColor !== null;

    // -------------------------------------------------------------------------
    // Game result
    // -------------------------------------------------------------------------

    const winner = game.gameResult.winner;

    const didPlayerWin =
        playerColor !== null &&
        winner === playerColor;

    const resultHeading =
        winner === null
            ? 'Game drawn'
            : didPlayerWin
                ? 'Congratulations!'
                : 'Game over';

    const resultSummary =
        winner === null
            ? 'The game ended in a draw.'
            : didPlayerWin
                ? 'You won this game!'
                : 'You lost this game.';

    // The popup is visible until the user dismisses this game result.
    const resultKey = [
        game.gameId,
        game.gameResult.status,
        winner ?? 'DRAW',
    ].join(':');

    const isResultModalOpen =
        !isGameInProgress &&
        dismissedResultKey !== resultKey;

    // -------------------------------------------------------------------------
    // Render
    // -------------------------------------------------------------------------

    return (
        <div className="
            min-h-dvh bg-slate-950 text-white
            min-[951px]:h-dvh min-[951px]:overflow-hidden
        ">
            <AppHeader
                user={user}
                onLogout={logout}
            />

            <main className="
                min-h-[calc(100dvh-4rem)]
                px-3 py-2 sm:px-6 sm:py-3
                min-[951px]:h-[calc(100dvh-4rem)]
                min-[951px]:min-h-0
                min-[951px]:overflow-hidden
            ">
                <div className="
                    mx-auto flex min-h-[calc(100dvh-5rem)]
                    max-w-[1600px] flex-col
                    min-[951px]:h-full
                    min-[951px]:min-h-0
                ">
                    {/* Main game layout */}
                    <section className="
                        mx-auto grid w-full
                        max-w-[min(100%,820px,calc(100dvh_-_330px))]
                        grid-cols-1 gap-2

                        min-[951px]:max-w-[1100px]
                        min-[951px]:min-h-0
                        min-[951px]:flex-1
                        min-[951px]:grid-cols-[180px_minmax(0,1fr)_clamp(160px,calc(100vw_-_1060px),320px)]
                        min-[951px]:grid-rows-[minmax(0,1fr)]
                        min-[951px]:gap-3
                    ">
                        {/* MOBILE: Opponent */}
                        <div className="
                            flex h-10 w-full min-w-0 items-center gap-2
                            min-[951px]:hidden
                        ">
                            <GamePlayerCard
                                name="Opponent"
                                capturedPieces={opponentCapturedPieces}
                                materialAdvantage={opponentMaterialAdvantage}
                                className="flex-1"
                            />

                            <GameClock
                                label="Opponent"
                                remainingMs={opponentRemainingMs}
                                turnStartTimeEpochMs={game.turnStartTimeEpochMs}
                                serverTimeEpochMs={game.serverTimeEpochMs}
                                isActive={isOpponentTurn}
                                onTimeExpired={handleClockExpired}
                            />
                        </div>

                        {/* DESKTOP: Player column */}
                        <div className="
                            hidden min-w-0
                            min-[951px]:col-start-1
                            min-[951px]:row-start-1
                            min-[951px]:flex
                            min-[951px]:h-full
                            min-[951px]:min-h-0
                            min-[951px]:flex-col
                            min-[951px]:items-stretch
                            min-[951px]:py-2
                        ">
                            <GamePlayerCard
                                name="Opponent"
                                capturedPieces={opponentCapturedPieces}
                                materialAdvantage={opponentMaterialAdvantage}
                            />

                            <div className="
                                flex min-h-0 flex-1
                                flex-col items-center justify-center gap-3
                            ">
                                <GameClock
                                    label="Opponent"
                                    remainingMs={opponentRemainingMs}
                                    turnStartTimeEpochMs={game.turnStartTimeEpochMs}
                                    serverTimeEpochMs={game.serverTimeEpochMs}
                                    isActive={isOpponentTurn}
                                    onTimeExpired={handleClockExpired}
                                />

                                <GameClock
                                    label="You"
                                    remainingMs={playerRemainingMs}
                                    turnStartTimeEpochMs={game.turnStartTimeEpochMs}
                                    serverTimeEpochMs={game.serverTimeEpochMs}
                                    isActive={isPlayerTurn}
                                    onTimeExpired={handleClockExpired}
                                />
                            </div>

                            <GamePlayerCard
                                name={user?.name || 'You'}
                                capturedPieces={playerCapturedPieces}
                                materialAdvantage={playerMaterialAdvantage}
                            />
                        </div>

                        {/* Chess board */}
                        <div className="
                            flex min-w-0 justify-center
                            min-[951px]:col-start-2
                            min-[951px]:row-start-1
                            min-[951px]:min-h-0
                            min-[951px]:items-center
                            min-[951px]:overflow-hidden
                        ">
                            <ChessBoard
                                key={[
                                    game.gameId,
                                    game.stateVersion,
                                    currentMoveIndex,
                                    playerColor ?? 'SPECTATOR',
                                    isReviewing ? 'REVIEW' : 'LIVE',
                                    isReviewing
                                        ? 'no-socket-error'
                                        : socketError ?? 'no-socket-error',
                                ].join(':')}
                                game={displayGame}
                                moveIndex={currentMoveIndex}
                                playerColor={playerColor}
                                isConnected={isConnected && !isReviewing}
                                onMove={sendMove}
                            />
                        </div>

                        {/* MOBILE: Current player */}
                        <div className="
                            flex h-10 w-full min-w-0 items-center gap-2
                            min-[951px]:hidden
                        ">
                            <GamePlayerCard
                                name={user?.name || 'You'}
                                capturedPieces={playerCapturedPieces}
                                materialAdvantage={playerMaterialAdvantage}
                                className="flex-1"
                            />

                            <GameClock
                                label="You"
                                remainingMs={playerRemainingMs}
                                turnStartTimeEpochMs={game.turnStartTimeEpochMs}
                                serverTimeEpochMs={game.serverTimeEpochMs}
                                isActive={isPlayerTurn}
                                onTimeExpired={handleClockExpired}
                            />
                        </div>

                        {/* Move history and actions */}
                        <div className="
                            min-w-0
                            min-[951px]:col-start-3
                            min-[951px]:row-start-1
                            min-[951px]:min-h-0
                        ">
                            <MoveHistoryPanel
                                historyItems={displayGame.historyItems}
                                fullMoveNumber={displayGame.fullMoveNumber}
                                drawOfferedBy={game.drawOfferedBy}
                                playerColor={playerColor}
                                currentMoveIndex={currentMoveIndex}
                                latestMoveIndex={latestMoveIndex}
                                isReviewing={isReviewing}
                                isReviewLoading={false}
                                canUseGameActions={canUseGameActions}
                                onReviewIndex={handleReviewIndex}
                                onReturnToLatest={handleReturnToLatest}
                                onOfferDraw={offerDraw}
                                onAcceptDraw={acceptDraw}
                                onDeclineDraw={declineDraw}
                                onResign={resign}
                            />
                        </div>
                    </section>
                </div>
            </main>

            {/* Game result popup */}
            {!isGameInProgress && isResultModalOpen && (
                <div className="
                    fixed inset-0 z-[100]
                    flex items-center justify-center
                    bg-black/70 p-4 backdrop-blur-sm
                ">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="game-result-title"
                        className="
                            w-full max-w-sm rounded-2xl
                            border border-slate-700
                            bg-slate-900 p-6 text-center
                            shadow-2xl shadow-black/50
                        "
                    >
                        <div className="
                            mx-auto flex h-16 w-16
                            items-center justify-center
                            rounded-2xl
                            bg-emerald-400/10 text-3xl
                        ">
                            {winner === null ? '½' : didPlayerWin ? '🏆' : '♟'}
                        </div>

                        <h2
                            id="game-result-title"
                            className="mt-4 text-2xl font-bold text-white"
                        >
                            {resultHeading}
                        </h2>

                        <p className="mt-2 text-sm text-slate-300">
                            {resultSummary}
                        </p>

                        <p className="mt-3 text-xs text-slate-500">
                            {getGameResultDescription(game.gameResult.status)}
                        </p>

                        {winner && (
                            <p className="mt-2 text-sm font-semibold text-emerald-300">
                                {winner === 'WHITE' ? 'White' : 'Black'} wins
                            </p>
                        )}

                        <div className="mt-6 flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => setDismissedResultKey(resultKey)}
                                className="
                                    w-full rounded-xl
                                    border border-slate-700
                                    bg-slate-800 px-4 py-3
                                    text-sm font-semibold text-white
                                    transition hover:bg-slate-700
                                "
                            >
                                View final position
                            </button>

                            <Link
                                to="/home"
                                className="
                                    w-full rounded-xl
                                    bg-emerald-300 px-4 py-3
                                    text-sm font-bold text-slate-950
                                    transition hover:bg-emerald-200
                                "
                            >
                                Back to lobby
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};