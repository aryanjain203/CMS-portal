import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useSnackbar } from 'notistack';
import { J_ID } from 'utils/constants';
import _get from 'lodash.get';
import { Grid, Box, TextField, Button, Divider, Typography, Paper } from '@mui/material';

import AuthWrapper1 from './AuthWrapper';
import { SET_USER_DETAILS } from 'store/actions';
import { getUser, authenticateWithGoogle, authenticateWithCredentials } from 'network/lib/login';
import CustomLoader from 'views/common/CustomLoader';
import GoogleSignIn from 'ui-component/atoms/GoogleSignIn';

const Login = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const [isLoading, setIsLoading] = useState(false);
    const [credentials, setCredentials] = useState({
        email: '',
        password: ''
    });

    const handleSuccessfulLogin = useCallback(
        (userDetails, userMetaDetails) => {
            dispatch({ type: SET_USER_DETAILS, payload: { ...userDetails, ...userMetaDetails } });

            const searchParams = new URLSearchParams(window.location.search);
            let navigateUrl = searchParams.get('ru');
            const navigateUrlClient = navigateUrl && navigateUrl.split('/')[1];

            const defaultsPortalPreferences = _get(userDetails, 'portalPreferences.defaults', {});
            const navClient = navigateUrlClient ? _get(userDetails.clients, navigateUrlClient, {}) : undefined;

            if (navClient && navClient.details) {
                navigate(`${navigateUrl}`);
            } else {
                const preferencedClient = defaultsPortalPreferences.client
                    ? _get(userDetails.clients, defaultsPortalPreferences.client, {})
                    : undefined;

                const defaultClientDetails = preferencedClient && preferencedClient.details;

                if (defaultClientDetails && defaultClientDetails.j_id) {
                    const jID = defaultClientDetails.j_id;
                    if (defaultsPortalPreferences.navigationPath && defaultsPortalPreferences.client === defaultClientDetails.client) {
                        navigateUrl = `${jID}/${defaultsPortalPreferences.navigationPath}`;
                    } else {
                        navigateUrl = jID;
                    }
                } else {
                    const firstClient = userDetails.clients && Object.keys(userDetails.clients)[0];
                    if (!firstClient) {
                        enqueueSnackbar('You do not have access to any client. Please contact jarvis.tech@timesinternet.in', {
                            variant: 'error'
                        });
                        return;
                    }
                    navigateUrl = _get(userDetails.clients, `${firstClient}.details.${J_ID}`, '');
                }

                navigate(`/${navigateUrl}`);
            }
            setIsLoading(false);
        },
        [dispatch, navigate, enqueueSnackbar]
    );

    const handleGoogleSignIn = async (credential) => {
        setIsLoading(true);
        try {
            const response = await authenticateWithGoogle(credential);
            const { data } = response;
            const { j_json: userDetails, j_meta: userMetaDetails, loginStatus } = data;

            if (loginStatus === 'success' || userDetails) {
                handleSuccessfulLogin(userDetails, userMetaDetails);
            } else {
                throw new Error('Authentication failed');
            }
        } catch (error) {
            console.error('Google authentication failed:', error);
            const errorMessage = error.response?.data?.message || 'Google authentication failed';
            enqueueSnackbar(`Authentication failed: ${errorMessage}`, {
                variant: 'error'
            });
            setIsLoading(false);
        }
    };

    const handleCredentialsChange = (field) => (event) => {
        setCredentials((prev) => ({
            ...prev,
            [field]: event.target.value
        }));
    };

    const handleCredentialsLogin = async (event) => {
        event.preventDefault();
        const email = credentials.email.trim();
        const password = credentials.password;

        if (!email || !password) {
            enqueueSnackbar('Please enter email and password', {
                variant: 'error'
            });
            return;
        }

        setIsLoading(true);
        try {
            const response = await authenticateWithCredentials(email, password);
            const { data } = response;
            const { j_json: userDetails, j_meta: userMetaDetails, loginStatus } = data;

            if (loginStatus === 'success' || userDetails) {
                handleSuccessfulLogin(userDetails, userMetaDetails);
            } else {
                throw new Error('Authentication failed');
            }
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Invalid email or password';
            enqueueSnackbar(`Authentication failed: ${errorMessage}`, {
                variant: 'error'
            });
            setIsLoading(false);
        }
    };

    const handleGoogleSignInError = (error) => {
        console.error('Google Sign-In error:', error);
        enqueueSnackbar(`Google Sign-In error: ${error}`, {
            variant: 'error'
        });
    };

    useEffect(() => {
        // Check if user is already authenticated (has valid session)
        getUser({})
            .then((response) => {
                const { data } = response;
                const { j_json: userDetails, j_meta: userMetaDetails, loginStatus } = data;
                if (loginStatus !== 'not login' && userDetails) {
                    handleSuccessfulLogin(userDetails, userMetaDetails);
                }
            })
            .catch(() => {
                // User not authenticated; show login options.
            });
    }, [handleSuccessfulLogin]);

    const renderAuthContent = () => {
        if (isLoading) {
            return <CustomLoader message="Authenticating..." />;
        }

        return (
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    width: '100%',
                    minHeight: '70vh',
                    px: 2
                }}
            >
                <Paper
                    elevation={8}
                    sx={{
                        width: '100%',
                        maxWidth: 440,
                        borderRadius: 3,
                        p: { xs: 3, sm: 4 },
                        backgroundColor: 'background.paper'
                    }}
                >
                    <Typography variant="h4" sx={{ textAlign: 'center', fontWeight: 600, mb: 0.5 }}>
                        Welcome
                    </Typography>
                    {/* <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
                        Sign in to continue to Jarvis Portal
                    </Typography> */}

                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <GoogleSignIn onCredentialResponse={handleGoogleSignIn} onError={handleGoogleSignInError} showHeader={false} />
                    </Box>

                    <Divider sx={{ my: 3 }}>OR CONTINUE WITH EMAIL</Divider>

                    <Box component="form" onSubmit={handleCredentialsLogin}>
                        <TextField
                            type="email"
                            label="Email"
                            value={credentials.email}
                            onChange={handleCredentialsChange('email')}
                            fullWidth
                            required
                            margin="normal"
                            autoComplete="email"
                        />
                        <TextField
                            type="password"
                            label="Password"
                            value={credentials.password}
                            onChange={handleCredentialsChange('password')}
                            fullWidth
                            required
                            margin="normal"
                            autoComplete="current-password"
                        />
                        <Button type="submit" variant="contained" size="large" fullWidth sx={{ mt: 2 }}>
                            Login with Email
                        </Button>
                    </Box>
                </Paper>
            </Box>
        );
    };

    return (
        <AuthWrapper1>
            <Grid container direction="column" justifyContent="center" sx={{ minHeight: '100vh' }}>
                {renderAuthContent()}
            </Grid>
        </AuthWrapper1>
    );
};

export default Login;
