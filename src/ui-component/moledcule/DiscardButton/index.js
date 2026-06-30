import { Fab, IconButton, Tooltip, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useParams } from 'react-router-dom';
import { getTypeInstanceById, updateTypeInstance } from 'network/lib/typeInstance';
import { DRAFTS, PUBLISHED } from 'utils/constants';
import UndoIcon from '@mui/icons-material/Undo';
import { useState } from 'react';
import PropTypes from 'prop-types';

const DiscardButton = ({ client: propClient, type: propType, id: propId }) => {
    const { enqueueSnackbar } = useSnackbar();
    const params = useParams();
    const { client: paramClient, type: paramType, id: paramId } = params;
    // Use props if provided, otherwise fall back to params
    const client = propClient || paramClient;
    const type = propType || paramType;
    const id = propId || paramId;
    const [openDialog, setOpenDialog] = useState(false);
    const handleDiscardDraft = async () => {
        try {
            // Get the latest published version
            const publishedResponse = await getTypeInstanceById(client, type, id, { db_env: PUBLISHED });
            if (publishedResponse.status === 200) {
                const publishedData = publishedResponse.data;
                // Update the draft version with the published data
                const updateResponse = await updateTypeInstance(
                    client,
                    type,
                    id,
                    {
                        ...publishedData,
                        j_meta: {
                            ...publishedData.j_meta,
                            j_save_old_version: true
                        }
                    },
                    DRAFTS
                );
                if (updateResponse.status === 200) {
                    enqueueSnackbar('Successfully set to latest published version', {
                        variant: 'success'
                    });
                    // Reload the page to show the updated version
                    window.location.reload();
                }
            }
        } catch (err) {
            const { response: { data = {} } = {} } = err || {};
            enqueueSnackbar(`Error in discarding draft: ${data.message}`, {
                variant: 'error'
            });
        }
    };
    const handleOpenDialog = () => {
        setOpenDialog(true);
    };
    const handleCloseDialog = () => {
        setOpenDialog(false);
    };
    return (
        <>
            <Tooltip title="Discard Draft">
                <Fab
                    component="div"
                    onClick={handleOpenDialog}
                    size="medium"
                    variant="circular"
                    color="secondary"
                    sx={{
                        marginBottom: '24px',
                        background: '#4055F5',
                        '&:hover': {
                            background: '#4055F5'
                        }
                    }}
                >
                    <IconButton size="large" disableRipple>
                        <UndoIcon sx={{ color: '#fff' }} />
                    </IconButton>
                </Fab>
            </Tooltip>
            <Dialog
                open={openDialog}
                onClose={handleCloseDialog}
                aria-labelledby="alert-dialog-title"
                aria-describedby="alert-dialog-description"
                PaperProps={{
                    sx: {
                        minWidth: '400px',
                        borderRadius: '8px',
                        boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)'
                    }
                }}
            >
                <DialogTitle
                    id="alert-dialog-title"
                    sx={{
                        backgroundColor: '#f5f5f5',
                        color: '#333',
                        fontWeight: 600,
                        fontSize: '1.1rem',
                        borderBottom: '1px solid #e0e0e0',
                        padding: '16px 24px'
                    }}
                >
                    Discard Draft Confirmation
                </DialogTitle>
                <DialogContent sx={{ padding: '24px' }}>
                    <div style={{ color: '#666', fontSize: '0.95rem' }}>
                        Are you sure you want to discard the current draft and revert to the latest published version? This action cannot be
                        undone.
                    </div>
                </DialogContent>
                <DialogActions
                    sx={{
                        padding: '16px 24px',
                        borderTop: '1px solid #e0e0e0',
                        justifyContent: 'flex-end'
                    }}
                >
                    <Button
                        onClick={handleCloseDialog}
                        sx={{
                            color: '#666',
                            textTransform: 'none',
                            '&:hover': {
                                backgroundColor: '#f5f5f5'
                            }
                        }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => {
                            handleDiscardDraft();
                            handleCloseDialog();
                        }}
                        sx={{
                            backgroundColor: '#4055F5',
                            color: '#fff',
                            textTransform: 'none',
                            '&:hover': {
                                backgroundColor: '#3448c4'
                            }
                        }}
                        autoFocus
                    >
                        Discard Draft
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

DiscardButton.propTypes = {
    client: PropTypes.string,
    type: PropTypes.string,
    id: PropTypes.string
};
export default DiscardButton;
