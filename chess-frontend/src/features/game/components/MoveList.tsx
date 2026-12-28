import React, {useEffect, useRef} from 'react';

import type {MoveNotation} from '../utils/notation';

interface MoveListProps {
    moves: MoveNotation[];
    currentMoveIndex: number;
    onSelectMove: (index: number) => void;
}

/** Desktop: bảng Trắng/Đen. Mobile: một dải cuộn ngang. */
export const MoveList: React.FC<MoveListProps> = ({
                                                      moves,
                                                      currentMoveIndex,
                                                      onSelectMove,
                                                  }) => {
    const listRef = useRef<HTMLOListElement>(null);

    // Giữ nước đang chọn trong tầm nhìn mà không cuộn cả trang.
    useEffect(() => {
        const list = listRef.current;
        const selected = list?.querySelector<HTMLElement>('[aria-current]');

        if (!list) {
            return;
        }

        if (!selected) {
            list.scrollTo({top: 0, left: 0});
            return;
        }

        const listBox = list.getBoundingClientRect();
        const box = selected.getBoundingClientRect();

        list.scrollBy({
            top: Math.min(0, box.top - listBox.top) +
                Math.max(0, box.bottom - listBox.bottom),
            left: Math.min(0, box.left - listBox.left) +
                Math.max(0, box.right - listBox.right),
        });
    }, [currentMoveIndex, moves.length]);

    if (moves.length === 0) {
        return (
            <p className="p-3 text-center text-sm text-slate-500">
                No moves yet.
            </p>
        );
    }

    // Mỗi hàng gồm nước của Trắng và (nếu có) của Đen.
    const rows: MoveNotation[][] = [];

    for (let index = 0; index < moves.length; index += 2) {
        rows.push(moves.slice(index, index + 2));
    }

    return (
        <ol
            ref={listRef}
            className="
                flex gap-3 overflow-x-auto px-3 py-2
                min-[900px]:block min-[900px]:h-full
                min-[900px]:overflow-y-auto min-[900px]:px-2
            "
        >
            {rows.map((row, rowIndex) => (
                <li
                    key={row[0].moveIndex}
                    className="
                        flex shrink-0 items-center gap-1
                        min-[900px]:grid min-[900px]:grid-cols-[2.5rem_1fr_1fr]
                        min-[900px]:rounded min-[900px]:px-1 min-[900px]:py-0.5
                        min-[900px]:even:bg-slate-800/40
                    "
                >
                    <span className="text-xs tabular-nums text-slate-500">
                        {rowIndex + 1}.
                    </span>

                    {row.map((move) => {
                        const isSelected = move.moveIndex === currentMoveIndex;

                        return (
                            <button
                                key={move.moveIndex}
                                type="button"
                                aria-current={isSelected ? 'step' : undefined}
                                onClick={() => onSelectMove(move.moveIndex)}
                                className={`
                                    justify-self-start whitespace-nowrap rounded
                                    px-2 py-1 text-sm font-semibold transition
                                    ${isSelected
                                    ? 'bg-slate-600 text-white'
                                    : 'text-slate-300 hover:bg-slate-800'}
                                `}
                            >
                                {move.san}
                            </button>
                        );
                    })}
                </li>
            ))}
        </ol>
    );
};
