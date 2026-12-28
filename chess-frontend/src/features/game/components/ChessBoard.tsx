import React, {useState} from 'react';

import type {
    GameViewState,
    PieceColor,
    PieceType, PromotionPieceType,
} from '../types/game';

import {BoardSquare} from './BoardSquare';
import {PromotionDialog} from './PromotionDialog';

interface ChessBoardProps {
    game: GameViewState;
    moveIndex: number;
    playerColor: PieceColor | null;
    isConnected: boolean;
    allowAnySide?: boolean;
    onMove: (
        from: string,
        to: string,
        promotionType?: PieceType,
    ) => boolean;
}

interface PendingMove {
    from: string;
    to: string;
}

interface PendingPromotion {
    from: string;
    to: string;
    color: PieceColor;
}

const getKingAura = (
    winner: PieceColor | null,
    kingColor: PieceColor,
): string => {
    if (winner === null) {
        return 'shadow-[inset_0_0_0_4px_#fcd34d]';
    }

    return winner === kingColor
        ? 'shadow-[inset_0_0_0_4px_#34d399]'
        : 'shadow-[inset_0_0_0_4px_#ef4444]';
};

export const ChessBoard: React.FC<ChessBoardProps> = ({
                                                          game,
                                                          moveIndex,
                                                          playerColor,
                                                          isConnected,
                                                          allowAnySide = false,
                                                          onMove,
                                                      }) => {
    const [selectedSquare, setSelectedSquare] =
        useState<string | null>(null);

    const [pendingMove, setPendingMove] =
        useState<PendingMove | null>(null);

    const [pendingPromotion, setPendingPromotion] =
        useState<PendingPromotion | null>(null);

    // Xoay bàn cờ theo góc nhìn của người chơi.
    const orientation = playerColor ?? 'WHITE';

    const files = orientation === 'WHITE'
        ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
        : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];

    const ranks = orientation === 'WHITE'
        ? [8, 7, 6, 5, 4, 3, 2, 1]
        : [1, 2, 3, 4, 5, 6, 7, 8];

    // Tạo danh sách 64 ô theo đúng orientation.
    const squares = ranks.flatMap((rank) =>
        files.map((file) => `${file}${rank}`),
    );

    const isGameOver =
        game.gameResult.status !== 'IN_PROGRESS';

    const isPlayerTurn =
        (
            allowAnySide ||
            (
                playerColor !== null &&
                playerColor === game.currentTurn
            )
        ) &&
        !isGameOver;

    const canInteract =
        isConnected &&
        isPlayerTurn &&
        pendingMove === null &&
        pendingPromotion === null;

    // Những ô có thể đi từ quân đang được chọn.
    const legalDestinations = selectedSquare
        ? game.legalMoves[selectedSquare] ?? []
        : [];

    // Tìm vị trí vua đang bị chiếu.
    const checkedKingSquare = game.inCheck
        ? Object.entries(game.board).find(
        ([, piece]) =>
            piece.type === 'KING' &&
            piece.color === game.currentTurn,
    )?.[0] ?? null
        : null;

    // Nước đi dẫn đến snapshot hiện tại.
    const lastMove = moveIndex > 0
        ? game.historyItems.find(
        (move) => move.moveIndex === moveIndex,
    ) ?? null
        : null;

    const handlePromotion = (promotionType: PromotionPieceType) => {
        if (!pendingPromotion) {
            return;
        }

        const {from, to} = pendingPromotion;

        const sent = onMove(from, to, promotionType);

        if (!sent) {
            return;
        }

        setPendingMove({from, to});
        setPendingPromotion(null);
        setSelectedSquare(null);
    };

    const handleSquareClick = (square: string) => {
        if (!canInteract) {
            return;
        }

        const piece = game.board[square];

        // Nếu đang chọn quân và click vào ô đi hợp lệ.
        if (
            selectedSquare &&
            legalDestinations.includes(square)
        ) {
            const movingPiece = game.board[selectedSquare];

            // Kiểm tra nước phong cấp.
            const isPromotion =
                movingPiece?.type === 'PAWN' &&
                (
                    (
                        movingPiece.color === 'WHITE' &&
                        square[1] === '8'
                    ) ||
                    (
                        movingPiece.color === 'BLACK' &&
                        square[1] === '1'
                    )
                );

            if (isPromotion && movingPiece) {
                setPendingPromotion({
                    from: selectedSquare,
                    to: square,
                    color: movingPiece.color,
                });
                return;
            }

            const sent = onMove(selectedSquare, square);

            if (sent) {
                setPendingMove({
                    from: selectedSquare,
                    to: square,
                });
                setSelectedSquare(null);
            }

            return;
        }

        // Click lại chính ô đang chọn để bỏ chọn.
        if (selectedSquare === square) {
            setSelectedSquare(null);
            return;
        }

        // Chỉ cho phép chọn quân của người chơi hiện tại
        // và quân đó phải có nước đi hợp lệ.
        if (
            piece &&
            piece.color === (
                allowAnySide
                    ? game.currentTurn
                    : playerColor
            ) &&
            (game.legalMoves[square]?.length ?? 0) > 0
        ) {
            setSelectedSquare(square);
            return;
        }

        setSelectedSquare(null);
    };

    return (
        <div className="relative aspect-square w-full">
            <div
                className="
                    grid h-full w-full grid-cols-8 grid-rows-8
                    overflow-hidden rounded-md shadow-2xl shadow-black/40
                "
                role="group"
                aria-label="Chess board"
            >
                {squares.map((square, index) => {
                    const row = Math.floor(index / 8);
                    const column = index % 8;
                    const piece = game.board[square];

                    return (
                        <BoardSquare
                            key={square}
                            square={square}
                            piece={piece}
                            isLight={(row + column) % 2 === 0}
                            isSelected={selectedSquare === square}
                            isLegalDestination={legalDestinations.includes(square)}
                            isLastMove={
                                lastMove?.from === square ||
                                lastMove?.to === square
                            }
                            isCheckedKing={checkedKingSquare === square}
                            auraClass={
                                piece?.type === 'KING' && isGameOver
                                    ? getKingAura(game.gameResult.winner, piece.color)
                                    : ''
                            }
                            showFileLabel={row === 7}
                            showRankLabel={column === 0}
                            disabled={!canInteract}
                            onClick={handleSquareClick}
                        />
                    );
                })}
            </div>

            {pendingPromotion && (
                <PromotionDialog
                    color={pendingPromotion.color}
                    onSelect={handlePromotion}
                    onCancel={() => setPendingPromotion(null)}
                />
            )}
        </div>
    );
};
