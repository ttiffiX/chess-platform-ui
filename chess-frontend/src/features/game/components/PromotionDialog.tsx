import React from 'react';

import type {PieceColor, PromotionPieceType} from '../types/game';
import {ChessPiece} from './ChessPiece';

const OPTIONS: { type: PromotionPieceType; label: string }[] = [
    {type: 'QUEEN', label: 'Queen'},
    {type: 'KNIGHT', label: 'Knight'},
    {type: 'ROOK', label: 'Rook'},
    {type: 'BISHOP', label: 'Bishop'},
];

interface PromotionDialogProps {
    color: PieceColor;
    onSelect: (type: PromotionPieceType) => void;
    onCancel: () => void;
}

export const PromotionDialog: React.FC<PromotionDialogProps> = ({
                                                                    color,
                                                                    onSelect,
                                                                    onCancel,
                                                                }) => (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-3">
        <div
            role="dialog"
            aria-label="Choose promotion"
            className="w-full max-w-xs rounded-xl bg-slate-100 p-3 shadow-2xl"
        >
            <div className="grid grid-cols-4 gap-2">
                {OPTIONS.map((option) => (
                    <button
                        key={option.type}
                        type="button"
                        title={option.label}
                        aria-label={option.label}
                        onClick={() => onSelect(option.type)}
                        className="
                            flex aspect-square items-center justify-center
                            rounded-lg transition hover:bg-emerald-200
                        "
                    >
                        <ChessPiece type={option.type} color={color}/>
                    </button>
                ))}
            </div>

            <button
                type="button"
                onClick={onCancel}
                className="mt-2 w-full rounded-lg py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-200"
            >
                Cancel
            </button>
        </div>
    </div>
);
