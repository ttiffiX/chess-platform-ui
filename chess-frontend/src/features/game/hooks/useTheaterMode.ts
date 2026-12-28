import {useState} from 'react';

const STORAGE_KEY = 'theaterMode';

/** Chế độ nhà hát, mặc định bật và được ghi nhớ giữa các lần mở. */
export const useTheaterMode = () => {
    const [isTheater, setIsTheater] = useState(
        () => window.localStorage.getItem(STORAGE_KEY) !== 'off',
    );

    const toggleTheater = () => {
        const next = !isTheater;

        window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
        setIsTheater(next);
    };

    return {isTheater, toggleTheater};
};
