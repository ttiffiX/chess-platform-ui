import React from 'react';

import type {PieceDto} from '../types/game';
import {ChessPiece} from './ChessPiece';

interface BoardSquareProps {
    square: string;
    piece: PieceDto | undefined;
    isLight: boolean;
    isSelected: boolean;
    isLegalDestination: boolean;
    isLastMove: boolean;
    isCheckedKing: boolean;
    /** Viền sáng cho hai vua khi ván cờ kết thúc. */
    auraClass: string;
    showFileLabel: boolean;
    showRankLabel: boolean;
    disabled: boolean;
    isDraggable: boolean;
    /** Quân ở ô này đang được kéo đi. */
    isDragSource: boolean;
    /** Con trỏ đang kéo quân nằm trên ô này. */
    isDragOver: boolean;
    onClick: (square: string) => void;
}

export const BoardSquare: React.FC<BoardSquareProps> = ({
                                                            square,
                                                            piece,
                                                            isLight,
                                                            isSelected,
                                                            isLegalDestination,
                                                            isLastMove,
                                                            isCheckedKing,
                                                            auraClass,
                                                            showFileLabel,
                                                            showRankLabel,
                                                            disabled,
                                                            isDraggable,
                                                            isDragSource,
                                                            isDragOver,
                                                            onClick,
                                                        }) => {
    const labelClass = `
        pointer-events-none absolute font-bold
        text-[clamp(0.55rem,1.4vw,0.8rem)]
        ${isLight ? 'text-[#769656]' : 'text-[#EEEED2]'}
    `;

    return (
        <button
            type="button"
            disabled={disabled}
            onClick={() => onClick(square)}
            aria-label={`${square}${
                piece ? ` ${piece.color} ${piece.type}` : ' empty'
            }`}
            aria-pressed={isSelected}
            className={`
                relative flex min-h-0 min-w-0 items-center justify-center
                disabled:cursor-default
                ${isLight ? 'bg-[#EEEED2]' : 'bg-[#769656]'}
                ${isDraggable ? 'cursor-grab touch-none active:cursor-grabbing' : ''}
                ${auraClass}
            `}
        >
            {(isSelected || isLastMove) && (
                <span className="pointer-events-none absolute inset-0 bg-yellow-300/50"/>
            )}

            {isCheckedKing && (
                <span className="
                    pointer-events-none absolute inset-0
                    bg-[radial-gradient(circle,rgba(239,68,68,0.95)_25%,transparent_75%)]
                "/>
            )}

            {piece && (
                <span className={`
                    relative flex h-full w-full items-center justify-center
                    ${isDragSource ? 'opacity-30' : ''}
                `}>
                    <ChessPiece type={piece.type} color={piece.color}/>
                </span>
            )}

            {isLegalDestination && (
                <span className={`
                    pointer-events-none absolute rounded-full
                    ${piece
                    ? 'inset-0 border-[5px] border-black/20'
                    : 'h-[30%] w-[30%] bg-black/20'}
                `}/>
            )}

            {isDragOver && (
                <span className="pointer-events-none absolute inset-0 border-4 border-white/70"/>
            )}

            {showFileLabel && (
                <span className={`${labelClass} bottom-0 right-1`}>
                    {square[0]}
                </span>
            )}

            {showRankLabel && (
                <span className={`${labelClass} left-1 top-0`}>
                    {square[1]}
                </span>
            )}
        </button>
    );
};
