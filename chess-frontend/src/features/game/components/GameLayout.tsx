import React from 'react';

interface GameLayoutProps {
    topPlayer: React.ReactNode;
    board: React.ReactNode;
    bottomPlayer: React.ReactNode;
    panel: React.ReactNode;
}

/**
 * Desktop: cột bàn cờ + panel bên phải cao bằng nhau.
 * Mobile: xếp dọc, panel nằm dưới.
 *
 * 12.5rem = header + padding + hai thanh người chơi + khoảng cách.
 */
export const GameLayout: React.FC<GameLayoutProps> = ({
                                                          topPlayer,
                                                          board,
                                                          bottomPlayer,
                                                          panel,
                                                      }) => (
    <main className="
        flex justify-center p-2 sm:p-3
        min-[900px]:min-h-[calc(100dvh-4rem)] min-[900px]:items-center
    ">
        <div className="
            flex w-full flex-col items-center gap-3
            min-[900px]:flex-row min-[900px]:items-stretch
            min-[900px]:justify-center
        ">
            <div className="
                flex w-full min-w-0 flex-col gap-2
                max-w-[max(280px,calc(100dvh_-_12.5rem))]
                min-[900px]:w-[max(280px,calc(100dvh_-_12.5rem))]
            ">
                {topPlayer}
                {board}
                {bottomPlayer}
            </div>

            <div className="
                relative w-full max-w-[max(280px,calc(100dvh_-_12.5rem))]
                min-[900px]:w-[300px] min-[900px]:shrink-0 xl:w-[360px]
            ">
                <div className="min-[900px]:absolute min-[900px]:inset-0">
                    {panel}
                </div>
            </div>
        </div>
    </main>
);
