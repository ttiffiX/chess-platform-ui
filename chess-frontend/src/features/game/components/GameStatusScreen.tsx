import React from 'react';
import {Link} from 'react-router-dom';

interface GameStatusScreenProps {
    /** null nghĩa là đang tải. */
    error: string | null;
}

export const GameStatusScreen: React.FC<GameStatusScreenProps> = ({error}) => (
    <main className="flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4">
        {error === null ? (
            <div className="text-center">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-300"/>
                <p className="mt-4 text-sm text-slate-400">Loading game...</p>
            </div>
        ) : (
            <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
                <h1 className="text-xl font-bold">Unable to open game</h1>
                <p className="mt-3 text-sm text-red-300">{error}</p>
                <Link
                    to="/home"
                    className="mt-6 inline-flex rounded-xl bg-emerald-300 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-200"
                >
                    Back to home
                </Link>
            </div>
        )}
    </main>
);
