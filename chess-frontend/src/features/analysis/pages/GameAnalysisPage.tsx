import React, {useEffect} from 'react';

import {Link, useParams} from 'react-router-dom';

import {useAuth} from '../../auth/hooks/useAuth';

import {AppHeader} from '../../../components/layout/AppHeader';

import {ChessBoard} from '../../game/components/ChessBoard';
import {GamePlayerCard} from '../../game/components/GamePlayerCard';
import {GameClock} from '../../game/components/GameClock';
import {GameLayout} from '../../game/components/GameLayout';

import {AnalysisMoveHistoryPanel} from '../components/AnalysisMoveHistoryPanel';

import {useGameAnalysis} from '../hooks/useGameAnalysis';

import {createAnalysisViewState} from '../utils/analysisView';

import {useToast} from '../../../shared/notifications/hooks/useToast';

import {
    getPiecesCapturedBy,
    getMaterialAdvantage,
} from '../../game/utils/materialScore';

import {
    GAME_STATUS_LABELS,
} from '../../game/utils/gameResult';

import {
    getAvatarUrl,
    getDisplayName,
} from '../../../utils/user';

import {formatTimeControl} from '../../../utils/time';

import type {
    GameResult,
    PieceColor,
} from '../../game/types/game';

import type {
    GameReplayDto,
} from '../types/gameAnalysis';

import type {
    AnalysisNode,
} from '../types/tree';

interface ClockSnapshot {
    whiteRemainingMs: number | null;
    blackRemainingMs: number | null;
}

const getClockSnapshot = (
    replay: GameReplayDto,
    path: AnalysisNode[],
): ClockSnapshot => {
    if (replay.baseSeconds <= 0) {
        return {
            whiteRemainingMs: null,
            blackRemainingMs: null,
        };
    }

    let whiteRemainingMs = replay.baseSeconds * 1000;
    let blackRemainingMs = replay.baseSeconds * 1000;

    for (const node of path) {
        if (
            node.ply === 0 ||
            node.moverClockAfterMs === null
        ) {
            continue;
        }

        if (node.ply % 2 === 1) {
            whiteRemainingMs = node.moverClockAfterMs;
        } else {
            blackRemainingMs = node.moverClockAfterMs;
        }
    }

    return {
        whiteRemainingMs,
        blackRemainingMs,
    };
};

const getOpponentColor = (
    playerColor: PieceColor,
): PieceColor => {
    return playerColor === 'WHITE'
        ? 'BLACK'
        : 'WHITE';
};

const getResultHeadline = (
    result: GameResult,
    playerColor: PieceColor,
): { text: string; className: string } => {
    if (result.winner === playerColor) {
        return {text: 'You won', className: 'text-emerald-300'};
    }

    if (result.winner) {
        return {text: 'You lost', className: 'text-rose-300'};
    }

    return {text: 'Draw', className: 'text-amber-300'};
};

const formatGameResult = (
    result: GameResult,
): string => {
    const label = GAME_STATUS_LABELS[result.status];

    if (result.winner === 'WHITE') {
        return `White wins · ${label}`;
    }

    if (result.winner === 'BLACK') {
        return `Black wins · ${label}`;
    }

    return label;
};

export const GameAnalysisPage: React.FC = () => {
    const {gameId} = useParams<{ gameId: string }>();

    const {user, logout} = useAuth();
    const {showError} = useToast();

    const {
        status,
        error,
        replay,
        tree,
        workspace,
        selectedNode,
        selectedPath,
        isAnalyzing,
        analysisError,
        boardResetVersion,
        selectNode,
        analyzeSelectedMove,
    } = useGameAnalysis(gameId ?? null);

    useEffect(() => {
        if (analysisError) {
            showError(analysisError);
        }
    }, [analysisError, showError]);

    // ---------------------------------------------------------------------
    // Loading
    // ---------------------------------------------------------------------

    if (status === 'loading') {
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
                            Reconstructing game replay...
                        </p>
                    </div>
                </main>
            </div>
        );
    }

    // ---------------------------------------------------------------------
    // Error
    // ---------------------------------------------------------------------

    if (status === 'error' || !replay || !tree || !workspace) {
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
                            Unable to load game analysis
                        </h1>

                        <p className="mt-3 text-sm text-red-300">
                            {error || 'Game replay is unavailable.'}
                        </p>

                        <Link
                            to="/history"
                            className="
                                mt-6 inline-flex rounded-xl
                                bg-emerald-300 px-5 py-2.5
                                text-sm font-bold text-slate-950
                                transition hover:bg-emerald-200
                            "
                        >
                            Back to game history
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    if (!selectedNode) {
        return null;
    }

    // ---------------------------------------------------------------------
    // Current analysis position
    // ---------------------------------------------------------------------

    const boardState = createAnalysisViewState(
        replay,
        workspace,
        user?.id ?? '',
    );

    const playerColor = replay.playerColor;
    const opponentColor = getOpponentColor(playerColor);

    const playerName = getDisplayName(user);
    const opponentName = replay.opponent.username || 'Opponent';

    const playerAvatarUrl = getAvatarUrl(user);
    const opponentAvatarUrl = replay.opponent.avatarUrl;

    // Captured pieces.
    const playerCapturedPieces = getPiecesCapturedBy(
        playerColor,
        boardState.capturedWhitePieces,
        boardState.capturedBlackPieces,
    );

    const opponentCapturedPieces = getPiecesCapturedBy(
        opponentColor,
        boardState.capturedWhitePieces,
        boardState.capturedBlackPieces,
    );

    // Material advantage.
    const playerMaterialAdvantage = getMaterialAdvantage(
        playerColor,
        boardState.capturedWhitePieces,
        boardState.capturedBlackPieces,
    );

    const opponentMaterialAdvantage = getMaterialAdvantage(
        opponentColor,
        boardState.capturedWhitePieces,
        boardState.capturedBlackPieces,
    );

    // Static clock snapshot for the selected path.
    const clockSnapshot = getClockSnapshot(
        replay,
        selectedPath,
    );

    const playerRemainingMs =
        playerColor === 'WHITE'
            ? clockSnapshot.whiteRemainingMs
            : clockSnapshot.blackRemainingMs;

    const opponentRemainingMs =
        opponentColor === 'WHITE'
            ? clockSnapshot.whiteRemainingMs
            : clockSnapshot.blackRemainingMs;

    const isPositionFinished =
        selectedNode.gameResult.status !== 'IN_PROGRESS';

    const headline = getResultHeadline(replay.gameResult, playerColor);

    // ---------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------

    return (
        <div className="min-h-dvh bg-slate-950 text-white">
            <GameLayout
                header={<AppHeader user={user} onLogout={logout}/>}
                topPlayer={
                    <GamePlayerCard
                        name={opponentName}
                        avatarUrl={opponentAvatarUrl}
                        capturedPieces={opponentCapturedPieces}
                        materialAdvantage={opponentMaterialAdvantage}
                        clock={
                            <GameClock
                                label="Opponent"
                                remainingMs={opponentRemainingMs}
                                turnStartTimeEpochMs={0}
                                serverTimeEpochMs={0}
                                isActive={false}
                            />
                        }
                    />
                }
                board={
                    <ChessBoard
                        key={[selectedNode.id, boardResetVersion].join(':')}
                        game={boardState}
                        moveIndex={selectedNode.ply}
                        playerColor={playerColor}
                        isConnected={!isAnalyzing && !isPositionFinished}
                        allowAnySide
                        onMove={analyzeSelectedMove}
                    />
                }
                bottomPlayer={
                    <GamePlayerCard
                        name={playerName}
                        avatarUrl={playerAvatarUrl}
                        capturedPieces={playerCapturedPieces}
                        materialAdvantage={playerMaterialAdvantage}
                        clock={
                            <GameClock
                                label="You"
                                remainingMs={playerRemainingMs}
                                turnStartTimeEpochMs={0}
                                serverTimeEpochMs={0}
                                isActive={false}
                            />
                        }
                    />
                }
                panel={
                    <AnalysisMoveHistoryPanel
                        header={
                            <header className="shrink-0 border-b border-slate-800 px-3 py-3 text-center">
                                <h2 className={`text-xl font-bold ${headline.className}`}>
                                    {headline.text}
                                </h2>

                                <p className="mt-0.5 text-sm font-medium text-slate-200">
                                    {formatGameResult(replay.gameResult)}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {formatTimeControl(
                                        replay.baseSeconds,
                                        replay.incrementSeconds,
                                    )}
                                    {' · '}{replay.plyCount} plies
                                </p>

                                {selectedNode.source === 'VARIATION' && isPositionFinished && (
                                    <p className="mt-1 text-xs font-semibold text-sky-300">
                                        Variation: {formatGameResult(selectedNode.gameResult)}
                                    </p>
                                )}
                            </header>
                        }
                        tree={tree}
                        selectedNodeId={workspace.selectedNodeId}
                        isAnalyzing={isAnalyzing}
                        onSelectNode={selectNode}
                    />
                }
            />
        </div>
    );
};
