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
        <div className="flex h-6 min-w-0 items-center gap-1 overflow-hidden">
            {groups.map((group) => (
                <span
                    key={group[0].type}
                    // Làm mềm nét để đỡ răng cưa; quân đen chỉ tối hơn quân trắng.
                    className={`flex shrink-0 ${
                        group[0].color === 'WHITE'
                            ? '[filter:contrast(.45)_brightness(1.45)]'
                            : '[filter:contrast(.45)_brightness(1.45)_brightness(.45)]'
                    }`}
                >
                    {group.map((piece, index) => (
                        <span
                            key={index}
                            title={piece.type}
                            className="-ml-[13px] flex h-6 w-6 items-center justify-center first:ml-0"
                        >
                            {/* Cả hai bên dùng hình quân trắng để cùng một kiểu nét. */}
                            <ChessPiece type={piece.type} color="WHITE"/>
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