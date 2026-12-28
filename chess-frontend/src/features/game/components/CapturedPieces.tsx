import React from 'react';

import type {PieceDto, PieceType} from '../types/game';
import {ChessPiece} from './ChessPiece';

const DISPLAY_ORDER: PieceType[] = [
    'PAWN', 'KNIGHT', 'BISHOP', 'ROOK', 'QUEEN',
];

interface CapturedPiecesProps {
    pieces: PieceDto[];
    materialAdvantage: number;
}

export const CapturedPieces: React.FC<CapturedPiecesProps> = ({
                                                                  pieces,
                                                                  materialAdvantage,
                                                              }) => {
    const groups = DISPLAY_ORDER
        .map((type) => pieces.filter((piece) => piece.type === type))
        .filter((group) => group.length > 0);

    return (
        <div className="flex h-4 min-w-0 items-center gap-1 overflow-hidden">
            {groups.map((group) => (
                <span key={group[0].type} className="flex shrink-0">
                    {group.map((piece, index) => (
                        <span
                            key={index}
                            title={piece.type}
                            className="-ml-2 flex h-4 w-4 first:ml-0"
                        >
                            <ChessPiece type={piece.type} color={piece.color}/>
                        </span>
                    ))}
                </span>
            ))}

            {materialAdvantage > 0 && (
                <span className="shrink-0 text-xs font-semibold text-slate-400">
                    +{materialAdvantage}
                </span>
            )}
        </div>
    );
};
