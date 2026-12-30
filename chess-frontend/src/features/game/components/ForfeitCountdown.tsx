import React, {useEffect, useState} from 'react';

// Im lặng lúc đầu để F5 hay mạng chập chờn không làm đếm ngược nháy lên rồi tắt.
// Hạn xử thua ở BE là 40s nên khi hiện ra còn 30s.
const SHOW_DELAY_MS = 10_000;

interface ForfeitCountdownProps {
    /** Mốc theo performance.now(). */
    deadline: number;
}

/** Đếm ngược đến lúc đối thủ vắng mặt bị xử thua. */
export const ForfeitCountdown: React.FC<ForfeitCountdownProps> = ({deadline}) => {
    const [reading, setReading] =
        useState<{ deadline: number; seconds: number } | null>(null);

    useEffect(() => {
        const update = () => {
            setReading({
                deadline,
                seconds: Math.max(0, Math.ceil((deadline - performance.now()) / 1000)),
            });
        };

        let intervalId: number | undefined;

        const delayId = window.setTimeout(() => {
            update();
            intervalId = window.setInterval(update, 250);
        }, SHOW_DELAY_MS);

        return () => {
            window.clearTimeout(delayId);
            window.clearInterval(intervalId);
        };
    }, [deadline]);

    // Bỏ qua số đọc của mốc cũ.
    if (reading?.deadline !== deadline) {
        return null;
    }

    return (
        <span role="status" className="shrink-0 text-xs font-medium text-amber-400">
            Disconnected · <span className="tabular-nums">{reading.seconds}s</span>
        </span>
    );
};
