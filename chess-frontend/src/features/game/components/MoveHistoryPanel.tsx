import React from 'react';
import {Link} from 'react-router-dom';

import type {MoveNotation} from '../utils/notation';
import {GameActionBar, type GameActionBarProps} from './GameActionBar';
import {MoveList} from './MoveList';
import {ReviewControls} from './ReviewControls';

interface MoveHistoryPanelProps extends GameActionBarProps {
    statusText: string;
    moves: MoveNotation[];
    currentMoveIndex: number;
    latestMoveIndex: number;
    isGameOver: boolean;
    onReviewIndex: (index: number) => void;
}

export const MoveHistoryPanel: React.FC<MoveHistoryPanelProps> = ({
                                                                      statusText,
                                                                      moves,
                                                                      currentMoveIndex,
                                                                      latestMoveIndex,
                                                                      isGameOver,
                                                                      onReviewIndex,
                                                                      ...actions
                                                                  }) => (
    <aside className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl bg-slate-900">
        <h2
            aria-live="polite"
            className="shrink-0 border-b border-slate-800 px-3 py-3 text-center text-sm font-bold"
        >
            {statusText}
        </h2>

        <div className="min-h-0 flex-1">
            <MoveList
                moves={moves}
                currentMoveIndex={currentMoveIndex}
                onSelectMove={onReviewIndex}
            />
        </div>

        <div className="shrink-0 space-y-2 border-t border-slate-800 p-2">
            <ReviewControls
                currentMoveIndex={currentMoveIndex}
                latestMoveIndex={latestMoveIndex}
                onReviewIndex={onReviewIndex}
            />

            {isGameOver ? (
                <Link
                    to="/home"
                    className="
                        block rounded-lg bg-emerald-500 py-2.5 text-center
                        text-sm font-bold text-slate-950 hover:bg-emerald-400
                    "
                >
                    Back to lobby
                </Link>
            ) : (
                <GameActionBar {...actions}/>
            )}
        </div>
    </aside>
);
