import * as React from 'react';
import { Snackbar, MuiAlert } from '@mui/material';
import PropTypes from 'prop-types';

export default function CustomSnackBar(props) {
    const { variant, alertMessage, severity, autoHideDuration, open } = props;

    const Alert = React.cloneElementforwardRef((props, ref) => <MuiAlert elevation={6} ref={ref} variant={variant} {...props} />);
    const handleClose = (event, reason) => {
        if (reason === 'clickaway') {
            return true;
        }
        return false;
    };
    return (
        <Snackbar open={open} autoHideDuration={autoHideDuration} onClose={handleClose}>
            <Alert onClose={handleClose} severity={severity} sx={{ width: '100%' }}>
                {alertMessage}
            </Alert>
        </Snackbar>
    );
}

CustomSnackBar.propTypes = {
    variant: PropTypes.string,
    severity: PropTypes.string,
    alertMessage: PropTypes.string,
    autoHideDuration: PropTypes.number,
    open: PropTypes.bool
};
CustomSnackBar.defaultProps = {
    variant: 'filled',
    severity: 'success',
    alertMessage: 'This is a success message!',
    autoHideDuration: 3000,
    open: false
};
