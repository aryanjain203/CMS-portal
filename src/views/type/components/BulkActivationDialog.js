import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Box,
    Typography,
    FormControlLabel,
    Switch,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import Button from '@mui/material/Button';

const BulkActivationDialog = ({
    open,
    onClose,
    isActive,
    setIsActive,
    updateMode,
    setUpdateMode,
    showPublishedOnly,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    onSubmit,
    loading
}) => {
    let actionText = 'Deactivate';
    if (loading) {
        actionText = 'Processing...';
    } else if (isActive) {
        actionText = 'Activate';
    }
    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>Bulk Activation/Deactivation</DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
                <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <FormControlLabel
                        control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} color="primary" />}
                        label={isActive ? 'Activate Instances' : 'Deactivate Instances'}
                    />
                </Box>

                <Box sx={{ mb: 3 }}>
                    <FormControl fullWidth>
                        <InputLabel>Update Mode</InputLabel>
                        <Select value={updateMode} label="Update Mode" onChange={(e) => setUpdateMode(e.target.value)}>
                            <MenuItem value="draft">Draft</MenuItem>
                            {showPublishedOnly && <MenuItem value="published">Published</MenuItem>}
                        </Select>
                    </FormControl>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                        {showPublishedOnly
                            ? 'Choose whether to update draft or published versions of the selected published instances.'
                            : 'Draft versions will be updated for the selected instances.'}
                    </Typography>
                </Box>

                <Box sx={{ mt: 1, border: '1px solid #e0e0e0', borderRadius: 1, p: 2 }}>
                    <Typography variant="subtitle2" sx={{ mb: 2 }}>
                        Activation Schedule (optional)
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Optionally provide a start and/or end time to activate instances for a specific period.
                    </Typography>
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <DateTimePicker
                                disablePast
                                clearable
                                label="Active Start Time"
                                value={startDate}
                                onChange={(newValue) => setStartDate(newValue)}
                                renderInput={(params) => <TextField {...params} fullWidth />}
                            />
                            <DateTimePicker
                                disablePast
                                clearable
                                label="Active End Time"
                                value={endDate}
                                onChange={(newValue) => setEndDate(newValue)}
                                renderInput={(params) => <TextField {...params} fullWidth />}
                            />
                        </Box>
                    </LocalizationProvider>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Cancel</Button>
                <Button onClick={onSubmit} variant="contained" disabled={loading}>
                    {actionText}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default BulkActivationDialog;
