import React, {useState} from 'react';
import {useParams} from 'react-router-dom';

import {AppHeader} from '../../../components/layout/AppHeader';
import {getAvatarUrl} from '../../../utils/user';
import {useAuth} from '../../auth/hooks/useAuth';

import {ChessBoard} from '../components/ChessBoard';
import {ForfeitCountdown} from '../components/ForfeitCountdown';
import {GameClock} from '../components/GameClock';
import {GameLayout} from '../components/GameLayout';
import {GamePlayerCard} from '../components/GamePlayerCard';
import {GameResultModal} from '../components/GameResultModal';
import {GameStatusScreen} from '../components/GameStatusScreen';
import {MoveHistoryPanel} from '../components/MoveHistoryPanel';

import {useLiveGame} from '../hooks/useLiveGame';
import {useMoveReview} from '../hooks/useMoveReview';

import {parseFen} from '../utils/fen';
import {GAME_STATUS_LABELS} from '../utils/gameResult';
import {createGameViewState} from '../utils/gameState';
import {getMaterialAdvantage, getPiecesCapturedBy} from '../utils/materialScore';
import {getMoveNotations} from '../utils/notation';

import type {PieceColor} from '../types/game';

export const GamePage: React.FC = () => {
    const {gameId} = useParams<{ gameId: string }>();
    const {user, logout, accessToken} = useAuth();

    const {
        game,
        error,
        isLoading,
        isConnected,
        socketError,
        sendMove,
        offerDraw,
        acceptDraw,
        declineDraw,
        resign,
        handleClockExpired,
        forfeitDeadlines,
    } = useLiveGame(gameId, accessToken);

    const latestMoveIndex = Math.max(0, (game?.historyItems.length ?? 0) - 1);

    const {currentMoveIndex, isReviewing, goToMove} =
        useMoveReview(gameId, latestMoveIndex);

    // Ván mà người dùng đã đóng popup kết quả.
    const [dismissedResultId, setDismissedResultId] =
        useState<string | null>(null);

    if (isLoading || error || !game) {
        return (
            <div className="min-h-dvh bg-slate-950 text-white">
                <AppHeader user={user} onLogout={logout}/>
                <GameStatusScreen
                    error={isLoading ? null : error ?? 'Game data is unavailable.'}
                />
            </div>
        );
    }

    // Bàn cờ đang hiển thị (có thể là một nước trong quá khứ).
    const displayGame = createGameViewState(game, currentMoveIndex, isReviewing);

    const playerColor: PieceColor | null =
        user?.id === game.whitePlayerId
            ? 'WHITE'
            : user?.id === game.blackPlayerId
                ? 'BLACK'
                : null;

    // Người xem (spectator) nhìn từ phía Trắng.
    const bottomColor: PieceColor = playerColor ?? 'WHITE';
    const topColor: PieceColor = bottomColor === 'WHITE' ? 'BLACK' : 'WHITE';

    const isGameInProgress = game.gameResult.status === 'IN_PROGRESS';

    // Đồng hồ luôn theo ván đang chơi, kể cả khi đang xem lại.
    const liveTurn = parseFen(game.fen).currentTurn;

    const renderPlayer = (color: PieceColor) => {
        const isMe = color === playerColor;
        const name = playerColor === null
            ? color === 'WHITE' ? 'White' : 'Black'
            : isMe ? user?.name || 'You' : 'Opponent';

        const forfeitDeadline = forfeitDeadlines[color];

        return (
            <GamePlayerCard
                name={name}
                notice={
                    !isMe && isGameInProgress && forfeitDeadline !== undefined
                        ? <ForfeitCountdown deadline={forfeitDeadline}/>
                        : null
                }
                avatarUrl={isMe ? getAvatarUrl(user) : null}
                capturedPieces={getPiecesCapturedBy(
                    color,
                    displayGame.capturedWhitePieces,
                    displayGame.capturedBlackPieces,
                )}
                materialAdvantage={getMaterialAdvantage(
                    color,
                    displayGame.capturedWhitePieces,
                    displayGame.capturedBlackPieces,
                )}
                clock={
                    <GameClock
                        label={name}
                        remainingMs={
                            color === 'WHITE'
                                ? game.whiteRemainingMs
                                : game.blackRemainingMs
                        }
                        turnStartTimeEpochMs={game.turnStartTimeEpochMs}
                        serverTimeEpochMs={game.serverTimeEpochMs}
                        isActive={isGameInProgress && liveTurn === color}
                        onTimeExpired={handleClockExpired}
                    />
                }
            />
        );
    };

    const statusText = !isGameInProgress
        ? GAME_STATUS_LABELS[game.gameResult.status]
        : isReviewing
            ? 'Reviewing earlier position'
            : !isConnected
                ? 'Connecting…'
                : playerColor === null
                    ? `${liveTurn === 'WHITE' ? 'White' : 'Black'} to move`
                    : liveTurn === playerColor
                        ? 'Your turn'
                        : "Opponent's turn";

    return (
        <div className="min-h-dvh bg-slate-950 text-white">
            <GameLayout
                header={<AppHeader user={user} onLogout={logout}/>}
                topPlayer={renderPlayer(topColor)}
                bottomPlayer={renderPlayer(bottomColor)}
                board={
                    <ChessBoard
                        // Remount để xoá lựa chọn/nước đang chờ khi state đổi.
                        key={[
                            game.gameId,
                            game.stateVersion,
                            currentMoveIndex,
                            playerColor ?? 'SPECTATOR',
                            isReviewing ? 'REVIEW' : socketError?.message ?? 'LIVE',
                        ].join(':')}
                        game={displayGame}
                        moveIndex={currentMoveIndex}
                        playerColor={playerColor}
                        isConnected={isConnected && !isReviewing}
                        onMove={sendMove}
                    />
                }
                panel={
                    <MoveHistoryPanel
                        statusText={statusText}
                        moves={getMoveNotations(game.historyItems, game.gameResult.status)}
                        currentMoveIndex={currentMoveIndex}
                        latestMoveIndex={latestMoveIndex}
                        onReviewIndex={goToMove}
                        isGameOver={!isGameInProgress}
                        canUseGameActions={
                            isConnected && !isReviewing && playerColor !== null
                        }
                        playerColor={playerColor}
                        drawOfferedBy={game.drawOfferedBy}
                        onOfferDraw={offerDraw}
                        onAcceptDraw={acceptDraw}
                        onDeclineDraw={declineDraw}
                        onResign={resign}
                    />
                }
            />

            {!isGameInProgress && dismissedResultId !== game.gameId && (
                <GameResultModal
                    result={game.gameResult}
                    playerColor={playerColor}
                    onClose={() => setDismissedResultId(game.gameId)}
                />
            )}
        </div>
    );
};
