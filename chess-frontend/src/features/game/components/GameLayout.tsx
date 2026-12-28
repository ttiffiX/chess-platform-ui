import React from 'react';

import {useTheaterMode} from '../hooks/useTheaterMode';

interface GameLayoutProps {
    header: React.ReactNode;
    topPlayer: React.ReactNode;
    board: React.ReactNode;
    bottomPlayer: React.ReactNode;
    panel: React.ReactNode;
}

/**
 * Desktop: cột bàn cờ + panel bên phải cao bằng nhau.
 * Mobile: xếp dọc, panel nằm dưới.
 *
 * --chrome là phần chiều cao không dành cho bàn cờ
 * (header, padding, hai thanh người chơi, khoảng cách).
 * Chế độ nhà hát (chỉ desktop) ẩn header để bàn cờ lớn hơn.
 */
export const GameLayout: React.FC<GameLayoutProps> = ({
                                                          header,
                                                          topPlayer,
                                                          board,
                                                          bottomPlayer,
                                                          panel,
                                                      }) => {
    const {isTheater, toggleTheater} = useTheaterMode();

    return (
        <div className={`
            [--chrome:12.5rem]
            ${isTheater ? 'min-[900px]:[--chrome:7rem]' : ''}
        `}>
            <div className={isTheater ? 'min-[900px]:hidden' : ''}>
                {header}
            </div>

            <main className={`
                flex justify-center p-2
                min-[900px]:items-center
                ${isTheater
                ? 'min-[900px]:min-h-dvh min-[900px]:py-1'
                : 'sm:p-3 min-[900px]:min-h-[calc(100dvh-4rem)]'}
            `}>
                <div className="
                    flex w-full flex-col items-center gap-3
                    min-[900px]:flex-row min-[900px]:items-stretch
                    min-[900px]:justify-center
                ">
                    <div className={`
                        flex w-full min-w-0 flex-col gap-2
                        max-w-[max(280px,calc(100dvh_-_var(--chrome)))]
                        min-[900px]:w-[max(280px,calc(100dvh_-_var(--chrome)))]
                        ${isTheater ? 'min-[900px]:gap-1' : ''}
                    `}>
                        {topPlayer}
                        {board}
                        {bottomPlayer}
                    </div>

                    <div className="
                        relative w-full max-w-[max(280px,calc(100dvh_-_var(--chrome)))]
                        min-[900px]:w-[300px] min-[900px]:shrink-0 xl:w-[360px]
                    ">
                        <div className="flex flex-col gap-1 min-[900px]:absolute min-[900px]:inset-0">
                            <button
                                type="button"
                                onClick={toggleTheater}
                                aria-pressed={isTheater}
                                className="
                                    hidden shrink-0 self-end rounded-lg
                                    border border-slate-600 bg-slate-800
                                    px-3 py-1.5 text-xs font-semibold text-slate-100
                                    transition hover:border-slate-500 hover:bg-slate-700
                                    min-[900px]:block
                                "
                            >
                                {isTheater ? '✕ Exit theater mode' : '⛶ Theater mode'}
                            </button>

                            <div className="min-[900px]:min-h-0 min-[900px]:flex-1">
                                {panel}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};
