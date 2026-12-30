import React from 'react';
import {Link} from 'react-router-dom';

import type {GameResult, PieceColor} from '../types/game';
import {getGameResultDescription} from '../utils/gameResult';

interface GameResultModalProps {
    result: GameResult;
    playerColor: PieceColor | null;
    onClose: () => void;
}

export const GameResultModal: React.FC<GameResultModalProps> = ({
                                                                    result,
                                                                    playerColor,
                                                                    onClose,
                                                                }) => {
    const {winner, status} = result;
    const didPlayerWin = playerColor !== null && winner === playerColor;

    // Ván bị hủy cũng không có người thắng nhưng không phải hòa.
    const isAborted = status === 'ABORTED';

    const heading = isAborted
        ? 'Game aborted'
        : winner === null
        ? 'Draw'
        : didPlayerWin
            ? 'You won!'
            : playerColor === null
                ? `${winner === 'WHITE' ? 'White' : 'Black'} won`
                : 'You lost';

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="game-result-title"
                className="w-full max-w-xs overflow-hidden rounded-2xl bg-slate-900 text-center shadow-2xl"
            >
                <div className={`px-6 py-5 ${didPlayerWin ? 'bg-emerald-600' : 'bg-slate-800'}`}>
                    <p className="text-3xl" aria-hidden="true">
                        {isAborted ? '✕' : winner === null ? '½' : didPlayerWin ? '🏆' : '♟'}
                    </p>

                    <h2 id="game-result-title" className="mt-1 text-2xl font-bold text-white">
                        {heading}
                    </h2>

                    <p className="mt-1 text-sm text-slate-200">
                        {getGameResultDescription(status)}
                    </p>
                </div>

                <div className="space-y-2 p-4">
                    <Link
                        to="/home"
                        className="block rounded-lg bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                    >
                        Back to lobby
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-lg bg-slate-800 py-3 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                        View final position
                    </button>
                </div>
            </div>
        </div>
    );
};
