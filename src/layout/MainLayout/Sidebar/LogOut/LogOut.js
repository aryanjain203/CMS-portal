import PropTypes from 'prop-types';
import { Box, Typography, Avatar, IconButton, Tooltip } from '@mui/material';
import LockResetIcon from '@mui/icons-material/LockReset';
import LogoutIcon from '@mui/icons-material/Logout';

const getInitials = (displayName, email) => {
    const source = displayName || email || '';
    return source
        .split(/[\s.@_-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('');
};

const LogOut = (props) => {
    const {
        userData: { displayName, email, password = '' },
        handleLogout,
        handleUpdatePassword
    } = props;
    const initials = getInitials(displayName, email);
    const label = displayName || email || 'User';
    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                px: 2,
                py: 1.5,
                background: '#FAFAFA'
            }}
        >
            <Avatar
                sx={{
                    width: 34,
                    height: 34,
                    fontSize: '13px',
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #4055F5 0%, #6B7FFF 100%)',
                    flexShrink: 0
                }}
            >
                {initials}
            </Avatar>

            <Typography
                sx={{
                    flex: 1,
                    fontSize: '12px',
                    fontWeight: 500,
                    color: 'text.secondary',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    minWidth: 0
                }}
                title={label}
            >
                {label}
            </Typography>

            <Box sx={{ display: 'flex', flexShrink: 0 }}>
                {password && (
                    <Tooltip title="Update Password" placement="top">
                        <IconButton
                            size="small"
                            onClick={handleUpdatePassword}
                            sx={{
                                color: '#4055F5',
                                '&:hover': { background: 'rgba(64,85,245,0.08)' },
                                '&:focus': { outline: 'none' }
                            }}
                        >
                            <LockResetIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                )}
                <Tooltip title="Logout" placement="top">
                    <IconButton
                        size="small"
                        onClick={handleLogout}
                        sx={{
                            color: '#E53935',
                            '&:hover': { background: 'rgba(229,57,53,0.08)' },
                            '&:focus': { outline: 'none' }
                        }}
                    >
                        <LogoutIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
        </Box>
    );
};

LogOut.propTypes = {
    userData: PropTypes.shape({
        displayName: PropTypes.string,
        email: PropTypes.string
    }).isRequired,
    handleLogout: PropTypes.func.isRequired,
    handleUpdatePassword: PropTypes.func.isRequired
};

export default LogOut;
