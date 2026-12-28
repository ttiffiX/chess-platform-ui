import React from 'react';

const ICONS = {
    first: 'M6 5v14M19 5l-7 7 7 7',
    previous: 'm15 18-6-6 6-6',
    next: 'm9 18 6-6-6-6',
    latest: 'M18 5v14M5 5l7 7-7 7',
};

interface ReviewControlsProps {
    currentMoveIndex: number;
    latestMoveIndex: number;
    onReviewIndex: (index: number) => void;
    disabled?: boolean;
}

export const ReviewControls: React.FC<ReviewControlsProps> = ({
                                                                  currentMoveIndex,
                                                                  latestMoveIndex,
                                                                  onReviewIndex,
                                                                  disabled = false,
                                                              }) => {
    const atStart = currentMoveIndex <= 0;
    const atEnd = currentMoveIndex >= latestMoveIndex;

    const controls = [
        {icon: ICONS.first, label: 'First move', target: 0, disabled: atStart},
        {icon: ICONS.previous, label: 'Previous move', target: currentMoveIndex - 1, disabled: atStart},
        {icon: ICONS.next, label: 'Next move', target: currentMoveIndex + 1, disabled: atEnd},
        {icon: ICONS.latest, label: 'Latest move', target: latestMoveIndex, disabled: atEnd},
    ];

    return (
        <div className="grid grid-cols-4 gap-1.5">
            {controls.map((control) => (
                <button
                    key={control.label}
                    type="button"
                    title={control.label}
                    aria-label={control.label}
                    disabled={disabled || control.disabled}
                    onClick={() => onReviewIndex(control.target)}
                    className="
                        flex h-11 items-center justify-center rounded-lg
                        bg-slate-800 text-slate-200 transition
                        hover:bg-slate-700
                        disabled:cursor-not-allowed disabled:opacity-35
                    "
                >
                    <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d={control.icon}/>
                    </svg>
                </button>
            ))}
        </div>
    );
};
