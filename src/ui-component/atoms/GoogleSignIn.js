import React, { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { GOOGLE_CLIENT_ID } from 'utils/constants';

const GoogleSignIn = ({ onCredentialResponse, onError, showHeader = true }) => {
    const googleButtonRef = useRef(null);
    const isGoogleScriptLoaded = useRef(false);
    const handleCredentialResponse = (response) => {
        console.log('Google Sign-In successful, ID token received');
        if (onCredentialResponse) {
            onCredentialResponse(response.credential);
        }
    };
    const initializeGoogleSignIn = () => {
        if (!window.google || !window.google.accounts) {
            console.error('Google Identity Services not available');
            return;
        }

        try {
            // Initialize Google Identity Services
            window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: handleCredentialResponse,
                auto_select: false,
                cancel_on_tap_outside: true
            });

            // Render the sign-in button
            if (googleButtonRef.current) {
                window.google.accounts.id.renderButton(googleButtonRef.current, {
                    theme: 'outline',
                    size: 'large',
                    type: 'standard',
                    text: 'signin_with',
                    shape: 'rectangular',
                    logo_alignment: 'left',
                    width: 300
                });
            }

            // Optionally show One Tap dialog (can be disabled if not needed)
            // window.google.accounts.id.prompt();
        } catch (error) {
            console.error('Error initializing Google Sign-In:', error);
            if (onError) {
                onError('Error initializing Google Sign-In');
            }
        }
    };

    useEffect(() => {
        // Check if Google Identity Services script is already loaded
        if (window.google && window.google.accounts) {
            initializeGoogleSignIn();
            return;
        }

        // Load Google Identity Services script if not already loaded
        if (!isGoogleScriptLoaded.current) {
            const script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = () => {
                isGoogleScriptLoaded.current = true;
                initializeGoogleSignIn();
            };
            script.onerror = () => {
                console.error('Failed to load Google Identity Services script');
                if (onError) {
                    onError('Failed to load Google Sign-In');
                }
            };
            document.head.appendChild(script);
        }

        // eslint-disable-next-line consistent-return
        return () => {
            // Cleanup: remove the script when component unmounts
            const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
            if (existingScript) {
                existingScript.remove();
            }
        };
    }, []);

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                padding: 3
            }}
        >
            <Typography variant="h5" component="h1" gutterBottom>
                Sign in to Jarvis Portal
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Use your Google account to access the portal
            </Typography>
            <div ref={googleButtonRef} />
            {GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID' && (
                <Typography variant="caption" color="error" sx={{ mt: 2 }}>
                    Warning: Google Client ID not configured. Please set REACT_APP_GOOGLE_CLIENT_ID environment variable.
                </Typography>
            )}
        </Box>
    );
};

export default GoogleSignIn;
