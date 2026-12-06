import React, {useEffect, useRef} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';

import {useAuth} from '../hooks/useAuth';
import {useToast} from '../../../shared/notifications/hooks/useToast';

export const OAuth2RedirectHandler: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const {isAuthenticated, isLoading} = useAuth();
    const {showError} = useToast();

    const error = searchParams.get('error');

    // Tránh xử lý cùng một OAuth error nhiều lần trong StrictMode.
    const errorHandledRef = useRef(false);

    useEffect(() => {
        if (error) {
            if (errorHandledRef.current) {
                return;
            }

            errorHandledRef.current = true;

            const errorMessage = (() => {
                switch (error) {
                    case 'banned':
                        return 'Your account has been banned. Please contact support.';

                    case 'service_unavailable':
                        return 'Sign-in is temporarily unavailable. Please try again later.';

                    case 'invalid_oauth_user':
                    case 'invalid_oauth_attributes':
                        return 'Unable to complete Google sign-in. Please try again.';

                    default:
                        return 'Authentication failed. Please try again.';
                }
            })();

            showError(errorMessage);
            navigate('/login', {replace: true});
            return;
        }

        if (isLoading) {
            return;
        }

        navigate(
            isAuthenticated ? '/home' : '/login',
            {replace: true},
        );
    }, [
        error,
        isLoading,
        isAuthenticated,
        navigate,
        showError,
    ]);

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
            <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"/>
                <p className="text-slate-400 text-sm">
                    Completing authentication...
                </p>
            </div>
        </div>
    );
};