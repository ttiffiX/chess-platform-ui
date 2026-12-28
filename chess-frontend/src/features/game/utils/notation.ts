import type {
    GameHistoryRecordDto,
    GameStatus,
    PieceDto,
    PieceType,
} from '../types/game';

import {parseFen} from './fen';

export interface MoveNotation {
    moveIndex: number;
    san: string;
}

const PIECE_LETTERS: Record<PieceType, string> = {
    KING: 'K',
    QUEEN: 'Q',
    ROOK: 'R',
    BISHOP: 'B',
    KNIGHT: 'N',
    PAWN: '',
};

const toPoint = (square: string): [number, number] => [
    square.charCodeAt(0) - 97,
    Number(square[1]) - 1,
];

// Quân cùng loại ở ô `from` có đi tới được `to` không (bỏ qua trường hợp bị ghim).
const canReach = (
    board: Record<string, PieceDto>,
    type: PieceType,
    from: string,
    to: string,
): boolean => {
    const [fromFile, fromRank] = toPoint(from);
    const [toFile, toRank] = toPoint(to);
    const fileDelta = toFile - fromFile;
    const rankDelta = toRank - fromRank;

    if (type === 'KNIGHT') {
        return Math.abs(fileDelta * rankDelta) === 2;
    }

    const isStraight = fileDelta === 0 || rankDelta === 0;
    const isDiagonal = Math.abs(fileDelta) === Math.abs(rankDelta);

    const isAligned =
        (type === 'ROOK' && isStraight) ||
        (type === 'BISHOP' && isDiagonal) ||
        (type === 'QUEEN' && (isStraight || isDiagonal));

    if (!isAligned) {
        return false;
    }

    const steps = Math.max(Math.abs(fileDelta), Math.abs(rankDelta));

    for (let step = 1; step < steps; step += 1) {
        const file = fromFile + Math.sign(fileDelta) * step;
        const rank = fromRank + Math.sign(rankDelta) * step;

        if (board[`${String.fromCharCode(97 + file)}${rank + 1}`]) {
            return false;
        }
    }

    return true;
};

// Phân biệt khi có hai quân cùng loại cùng đi được tới một ô (ví dụ Nbd2).
const getDisambiguation = (
    board: Record<string, PieceDto>,
    piece: PieceDto,
    from: string,
    to: string,
): string => {
    const rivals = Object.entries(board)
        .filter(([square, other]) =>
            square !== from &&
            other.type === piece.type &&
            other.color === piece.color &&
            canReach(board, other.type, square, to),
        )
        .map(([square]) => square);

    if (rivals.length === 0) return '';
    if (rivals.every((square) => square[0] !== from[0])) return from[0];
    if (rivals.every((square) => square[1] !== from[1])) return from[1];

    return from;
};

const toSan = (previousFen: string, uci: string): string => {
    const {board} = parseFen(previousFen);
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const piece = board[from];

    if (!piece) {
        return `${from}-${to}`;
    }

    const fileDistance = toPoint(to)[0] - toPoint(from)[0];

    if (piece.type === 'KING' && Math.abs(fileDistance) === 2) {
        return fileDistance > 0 ? 'O-O' : 'O-O-O';
    }

    if (piece.type === 'PAWN') {
        // Tốt đổi cột nghĩa là ăn quân (kể cả bắt tốt qua đường).
        const move = fileDistance !== 0 ? `${from[0]}x${to}` : to;
        const promotion = uci[4] ? `=${uci[4].toUpperCase()}` : '';

        return `${move}${promotion}`;
    }

    return [
        PIECE_LETTERS[piece.type],
        getDisambiguation(board, piece, from, to),
        board[to] ? 'x' : '',
        to,
    ].join('');
};

/** Ký hiệu của một nước đi, kèm hậu tố chiếu (+) hoặc chiếu hết (#). */
export const getMoveSan = (
    previousFen: string,
    uci: string,
    inCheck: boolean,
    isMate: boolean,
): string => {
    const suffix = isMate ? '#' : inCheck ? '+' : '';

    return `${toSan(previousFen, uci)}${suffix}`;
};

/** Chuyển lịch sử UCI từ Backend thành ký hiệu đại số (e4, Nf3, O-O...). */
export const getMoveNotations = (
    records: GameHistoryRecordDto[],
    status: GameStatus,
): MoveNotation[] => {
    return records.flatMap((record, index) => {
        if (index === 0 || !record.move) {
            return [];
        }

        const isMate =
            status === 'CHECKMATE' && index === records.length - 1;

        return [{
            moveIndex: index,
            san: getMoveSan(
                records[index - 1].fen,
                record.move,
                record.inCheck,
                isMate,
            ),
        }];
    });
};
