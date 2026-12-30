import React from 'react';

import {Avatar} from '../../../components/common/Avatar';
import type {PieceDto} from '../types/game';
import {CapturedPieces} from './CapturedPieces';

interface GamePlayerCardProps {
    name: string;
    capturedPieces: PieceDto[];
    materialAdvantage: number;
    avatarUrl?: string | null;
    clock?: React.ReactNode;
    notice?: React.ReactNode;
}

/** Thanh người chơi nằm sát trên hoặc dưới bàn cờ. */
export const GamePlayerCard: React.FC<GamePlayerCardProps> = ({
                                                                  name,
                                                                  capturedPieces,
                                                                  materialAdvantage,
                                                                  avatarUrl,
                                                                  clock,
                                                                  notice,
                                                              }) => (
    <div className="flex h-12 min-w-0 items-center gap-2.5">
        <Avatar name={name} src={avatarUrl}/>

        <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
                <p
                    className="truncate text-sm font-semibold text-white"
                    title={name}
                >
                    {name}
                </p>
                {notice}
            </div>

            <CapturedPieces
                pieces={capturedPieces}
                materialAdvantage={materialAdvantage}
            />
        </div>

        {clock}
    </div>
);
