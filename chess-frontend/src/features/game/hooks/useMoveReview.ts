import {useCallback, useState} from 'react';

/** Vị trí đang xem lại. Đổi sang ván khác sẽ tự quay về vị trí mới nhất. */
export const useMoveReview = (
    gameId: string | undefined,
    latestMoveIndex: number,
) => {
    const [review, setReview] = useState<{
        gameId: string | undefined;
        moveIndex: number | null;
    }>({gameId: undefined, moveIndex: null});

    const reviewIndex =
        review.gameId === gameId ? review.moveIndex : null;

    const goToMove = useCallback((moveIndex: number) => {
        if (
            !Number.isInteger(moveIndex) ||
            moveIndex < 0 ||
            moveIndex > latestMoveIndex
        ) {
            return;
        }

        // Chọn vị trí mới nhất nghĩa là quay lại ván đang chơi.
        setReview({
            gameId,
            moveIndex: moveIndex === latestMoveIndex ? null : moveIndex,
        });
    }, [gameId, latestMoveIndex]);

    return {
        currentMoveIndex: reviewIndex ?? latestMoveIndex,
        isReviewing: reviewIndex !== null,
        goToMove,
    };
};
