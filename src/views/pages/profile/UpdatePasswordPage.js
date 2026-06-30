import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useNavigate, useParams } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { Box, Paper, Typography, TextField, Button, IconButton, InputAdornment, Link } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { updatePassword } from 'network/lib/login';
import { useSelector } from 'react-redux';

const PasswordField = ({ label, field, value, onChange, showMap, onToggleShow, autoComplete }) => (
    <TextField
        label={label}
        type={showMap[field] ? 'text' : 'password'}
        fullWidth
        required
        size="small"
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        sx={{ mb: 2 }}
        InputProps={{
            endAdornment: (
                <InputAdornment position="end">
                    <IconButton size="small" onClick={onToggleShow} edge="end" tabIndex={-1}>
                        {showMap[field] ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                </InputAdornment>
            )
        }}
    />
);

PasswordField.propTypes = {
    label: PropTypes.string.isRequired,
    field: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    showMap: PropTypes.object.isRequired,
    onToggleShow: PropTypes.func.isRequired,
    autoComplete: PropTypes.string
};
PasswordField.defaultProps = { autoComplete: 'off' };

const UpdatePasswordPage = () => {
    const navigate = useNavigate();
    const { client } = useParams();
    const userData = useSelector((state) => state.user);
    const { password = '' } = userData;

    useEffect(() => {
        if (!password) {
            navigate(`/${client}`);
        }
    }, [password, client, navigate]);
    const { enqueueSnackbar } = useSnackbar();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [showPasswords, setShowPasswords] = useState({ currentPassword: false, newPassword: false, confirmPassword: false });

    const onChangeField = (field) => (event) => setFormData((prev) => ({ ...prev, [field]: event.target.value }));
    const onToggleShow = (field) => () => setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));

    const handleSubmit = async (event) => {
        event.preventDefault();
        const { currentPassword, newPassword, confirmPassword } = formData;
        if (!currentPassword || !newPassword || !confirmPassword) {
            enqueueSnackbar('Please fill all fields', { variant: 'error' });
            return;
        }
        if (newPassword !== confirmPassword) {
            enqueueSnackbar('New password and confirm password do not match', { variant: 'error' });
            return;
        }
        if (newPassword.length < 6) {
            enqueueSnackbar('Password must be at least 6 characters', { variant: 'error' });
            return;
        }
        setIsSubmitting(true);
        try {
            await updatePassword(currentPassword, newPassword);
            enqueueSnackbar('Password updated successfully', { variant: 'success' });
            navigate(`/${client}`);
        } catch (error) {
            enqueueSnackbar(error.response?.data?.message || 'Unable to update password', { variant: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', minHeight: '80vh', pt: { xs: 4, sm: 8 }, px: 2 }}>
            <Paper
                elevation={0}
                sx={{
                    width: '100%',
                    maxWidth: 420,
                    borderRadius: 3,
                    border: '1px solid #E0E0E0',
                    overflow: 'hidden'
                }}
            >
                {/* Card header accent */}
                <Box sx={{ background: 'linear-gradient(135deg, #4055F5 0%, #6B7FFF 100%)', px: 4, pt: 4, pb: 3, textAlign: 'center' }}>
                    <Box
                        sx={{
                            width: 56,
                            height: 56,
                            borderRadius: '50%',
                            background: 'rgba(255,255,255,0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            mx: 'auto',
                            mb: 1.5
                        }}
                    >
                        <LockOutlinedIcon sx={{ color: '#fff', fontSize: 28 }} />
                    </Box>
                    <Typography variant="h5" sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}>
                        Update Password
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                        Keep your account secure with a strong password
                    </Typography>
                </Box>

                {/* Form body */}
                <Box sx={{ px: 4, py: 3 }}>
                    <Box component="form" onSubmit={handleSubmit}>
                        <PasswordField
                            label="Current Password"
                            field="currentPassword"
                            value={formData.currentPassword}
                            onChange={onChangeField('currentPassword')}
                            showMap={showPasswords}
                            onToggleShow={onToggleShow('currentPassword')}
                            autoComplete="current-password"
                        />
                        <PasswordField
                            label="New Password"
                            field="newPassword"
                            value={formData.newPassword}
                            onChange={onChangeField('newPassword')}
                            showMap={showPasswords}
                            onToggleShow={onToggleShow('newPassword')}
                            autoComplete="new-password"
                        />
                        <PasswordField
                            label="Confirm New Password"
                            field="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={onChangeField('confirmPassword')}
                            showMap={showPasswords}
                            onToggleShow={onToggleShow('confirmPassword')}
                            autoComplete="new-password"
                        />

                        <Button
                            fullWidth
                            type="submit"
                            variant="contained"
                            disabled={isSubmitting}
                            sx={{
                                mt: 1,
                                py: 1.2,
                                background: '#4055F5',
                                borderRadius: 2,
                                fontWeight: 600,
                                textTransform: 'none',
                                fontSize: '15px',
                                '&:hover': { background: '#3346D4' }
                            }}
                        >
                            {isSubmitting ? 'Updating...' : 'Update Password'}
                        </Button>
                    </Box>

                    <Box sx={{ textAlign: 'center', mt: 2.5 }}>
                        <Link
                            component="button"
                            underline="hover"
                            onClick={() => navigate(`/${client}`)}
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.5,
                                fontSize: '13px',
                                color: 'text.secondary',
                                cursor: 'pointer'
                            }}
                        >
                            <ArrowBackIcon sx={{ fontSize: 14 }} />
                            Back to dashboard
                        </Link>
                    </Box>
                </Box>
            </Paper>
        </Box>
    );
};

export default UpdatePasswordPage;
