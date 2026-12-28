import React, {useState} from 'react';

import type {
    GameViewState,
    PieceColor,
    PieceType, PromotionPieceType,
} from '../types/game';

import {BoardSquare} from './BoardSquare';
import {ChessPiece} from './ChessPiece';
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
    promotionType?: PromotionPieceType;
}

interface DragState {
    pointerId: number;
    from: string;
    startX: number;
    startY: number;
    // Chỉ thành true sau khi con trỏ di chuyển đủ xa, để click vẫn hoạt động.
    active: boolean;
    // Vị trí con trỏ tính theo % kích thước bàn cờ.
    x: number;
    y: number;
    over: string | null;
}

const DRAG_THRESHOLD_PX = 4;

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

    const [drag, setDrag] =
        useState<DragState | null>(null);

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

        setPendingMove({from, to, promotionType});
        setPendingPromotion(null);
        setSelectedSquare(null);
    };

    // Chỉ cho phép chọn/kéo quân của người chơi hiện tại
    // và quân đó phải có nước đi hợp lệ.
    const isMovable = (square: string): boolean =>
        game.board[square]?.color === (
            allowAnySide
                ? game.currentTurn
                : playerColor
        ) &&
        (game.legalMoves[square]?.length ?? 0) > 0;

    // Dùng chung cho cả click và kéo thả; `to` phải là ô đi hợp lệ.
    const tryMove = (from: string, to: string) => {
        const movingPiece = game.board[from];

        // Kiểm tra nước phong cấp.
        const isPromotion =
            movingPiece?.type === 'PAWN' &&
            (
                (movingPiece.color === 'WHITE' && to[1] === '8') ||
                (movingPiece.color === 'BLACK' && to[1] === '1')
            );

        if (isPromotion && movingPiece) {
            setPendingPromotion({from, to, color: movingPiece.color});
            return;
        }

        if (onMove(from, to)) {
            setPendingMove({from, to});
            setSelectedSquare(null);
        }
    };

    const handleSquareClick = (square: string) => {
        if (!canInteract) {
            return;
        }

        // Nếu đang chọn quân và click vào ô đi hợp lệ.
        if (
            selectedSquare &&
            legalDestinations.includes(square)
        ) {
            tryMove(selectedSquare, square);
            return;
        }

        // Click lại chính ô đang chọn để bỏ chọn.
        if (selectedSquare === square) {
            setSelectedSquare(null);
            return;
        }

        setSelectedSquare(isMovable(square) ? square : null);
    };

    // Đổi toạ độ con trỏ thành vị trí (%) và ô đang nằm dưới con trỏ.
    const locatePointer = (event: React.PointerEvent<HTMLDivElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        const isInside = x >= 0 && x < 100 && y >= 0 && y < 100;

        return {
            x,
            y,
            over: isInside
                ? squares[Math.floor(y / 12.5) * 8 + Math.floor(x / 12.5)]
                : null,
        };
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!canInteract || !event.isPrimary || event.button !== 0) {
            return;
        }

        const location = locatePointer(event);

        if (!location.over || !isMovable(location.over)) {
            return;
        }

        setDrag({
            ...location,
            pointerId: event.pointerId,
            from: location.over,
            startX: event.clientX,
            startY: event.clientY,
            active: false,
        });
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        // Nút chuột đã được nhả ngoài bàn cờ trước khi bắt đầu kéo.
        if (event.buttons === 0) {
            setDrag(null);
            return;
        }

        if (!drag.active) {
            const distance = Math.hypot(
                event.clientX - drag.startX,
                event.clientY - drag.startY,
            );

            if (distance < DRAG_THRESHOLD_PX) {
                return;
            }

            // Vẫn nhận được sự kiện khi con trỏ đi ra ngoài bàn cờ.
            event.currentTarget.setPointerCapture(event.pointerId);
            setSelectedSquare(drag.from);
        }

        setDrag({...drag, ...locatePointer(event), active: true});
    };

    const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        setDrag(null);

        if (!drag.active || !canInteract) {
            return;
        }

        const {over} = locatePointer(event);

        // Thả vào ô không hợp lệ: quân trở về chỗ cũ và vẫn được chọn.
        if (over && game.legalMoves[drag.from]?.includes(over)) {
            tryMove(drag.from, over);
        }
    };

    // Hiển thị quân ở ô đích ngay trong lúc chờ server xác nhận.
    const getDisplayedPiece = (square: string) => {
        if (pendingMove?.from === square) {
            return undefined;
        }

        if (pendingMove?.to === square) {
            const moved = game.board[pendingMove.from];

            return moved && pendingMove.promotionType
                ? {...moved, type: pendingMove.promotionType}
                : moved;
        }

        return game.board[square];
    };

    const draggedPiece = drag?.active && canInteract
        ? game.board[drag.from]
        : undefined;

    return (
        <div className="relative aspect-square w-full">
            <div
                className="
                    grid h-full w-full select-none grid-cols-8 grid-rows-8
                    overflow-hidden rounded-md shadow-2xl shadow-black/40
                "
                role="group"
                aria-label="Chess board"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => setDrag(null)}
            >
                {squares.map((square, index) => {
                    const row = Math.floor(index / 8);
                    const column = index % 8;
                    const piece = getDisplayedPiece(square);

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
                            isDraggable={canInteract && isMovable(square)}
                            isDragSource={
                                draggedPiece !== undefined && drag?.from === square
                            }
                            isDragOver={
                                draggedPiece !== undefined && drag?.over === square
                            }
                            onClick={handleSquareClick}
                        />
                    );
                })}
            </div>

            {drag && draggedPiece && (
                <div
                    className="
                        pointer-events-none absolute z-20
                        flex h-[12.5%] w-[12.5%] -translate-x-1/2 -translate-y-1/2
                        items-center justify-center drop-shadow-xl
                    "
                    style={{left: `${drag.x}%`, top: `${drag.y}%`}}
                >
                    <ChessPiece type={draggedPiece.type} color={draggedPiece.color}/>
                </div>
            )}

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
