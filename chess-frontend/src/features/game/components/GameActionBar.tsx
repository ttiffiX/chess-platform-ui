import React, {useState} from 'react';

import type {PieceColor} from '../types/game';

export interface GameActionBarProps {
    canUseGameActions: boolean;
    playerColor: PieceColor | null;
    drawOfferedBy: PieceColor | null;

    onOfferDraw: () => void;
    onAcceptDraw: () => void;
    onDeclineDraw: () => void;
    onResign: () => void;
}

interface ActionButtonProps {
    children: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    tone?: 'neutral' | 'primary' | 'danger';
}

const TONES = {
    neutral: 'bg-slate-800 text-slate-200 hover:bg-slate-700',
    primary: 'bg-emerald-500 text-slate-950 hover:bg-emerald-400',
    danger: 'bg-red-500 text-white hover:bg-red-400',
};

const ActionButton: React.FC<ActionButtonProps> = ({
                                                       children,
                                                       onClick,
                                                       disabled,
                                                       tone = 'neutral',
                                                   }) => (
    <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`
            flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition
            disabled:cursor-not-allowed disabled:opacity-40
            ${TONES[tone]}
        `}
    >
        {children}
    </button>
);

export const GameActionBar: React.FC<GameActionBarProps> = ({
                                                                canUseGameActions,
                                                                playerColor,
                                                                drawOfferedBy,
                                                                onOfferDraw,
                                                                onAcceptDraw,
                                                                onDeclineDraw,
                                                                onResign,
                                                            }) => {
    // Xác nhận ngay trong panel thay cho window.confirm.
    const [confirming, setConfirming] =
        useState<'draw' | 'resign' | null>(null);

    const hasOwnDrawOffer =
        drawOfferedBy !== null && drawOfferedBy === playerColor;

    const hasOpponentDrawOffer =
        drawOfferedBy !== null &&
        playerColor !== null &&
        drawOfferedBy !== playerColor;

    if (hasOpponentDrawOffer) {
        return (
            <div>
                <p className="mb-2 text-center text-sm text-amber-300">
                    Your opponent offers a draw.
                </p>

                <div className="flex gap-1.5">
                    <ActionButton tone="primary" disabled={!canUseGameActions} onClick={onAcceptDraw}>
                        Accept
                    </ActionButton>
                    <ActionButton disabled={!canUseGameActions} onClick={onDeclineDraw}>
                        Decline
                    </ActionButton>
                </div>
            </div>
        );
    }

    if (confirming && canUseGameActions) {
        const confirm = () => {
            (confirming === 'draw' ? onOfferDraw : onResign)();
            setConfirming(null);
        };

        return (
            <div className="flex gap-1.5">
                <ActionButton
                    tone={confirming === 'draw' ? 'primary' : 'danger'}
                    onClick={confirm}
                >
                    {confirming === 'draw' ? 'Offer draw?' : 'Resign?'}
                </ActionButton>
                <ActionButton onClick={() => setConfirming(null)}>
                    Cancel
                </ActionButton>
            </div>
        );
    }

    return (
        <div className="flex gap-1.5">
            <ActionButton
                disabled={!canUseGameActions || hasOwnDrawOffer}
                onClick={() => setConfirming('draw')}
            >
                {hasOwnDrawOffer ? 'Draw offered…' : '½ Draw'}
            </ActionButton>
            <ActionButton
                disabled={!canUseGameActions}
                onClick={() => setConfirming('resign')}
            >
                ⚑ Resign
            </ActionButton>
        </div>
    );
};
