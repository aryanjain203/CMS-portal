import React from 'react';
import { Box } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import ActivateIcon from '@mui/icons-material/PlayArrow';
import DeactivateIcon from '@mui/icons-material/Pause';

const FloatingBulkActions = ({ bulkActionLoading, isActive, onPublishClick, onDeleteClick, onActivateClick }) => (
    <>
        <Box
            onClick={() => !bulkActionLoading && onPublishClick()}
            className={`fab fab-publish${bulkActionLoading ? ' fab-disabled' : ''}`}
            title="Publish Selected"
        >
            <CloudUploadIcon className="fab-icon" />
        </Box>

        <Box
            onClick={() => !bulkActionLoading && onDeleteClick()}
            className={`fab fab-delete${bulkActionLoading ? ' fab-disabled' : ''}`}
            title="Delete Selected"
        >
            <DeleteIcon className="fab-icon" />
        </Box>

        <Box
            onClick={() => !bulkActionLoading && onActivateClick()}
            className={`fab fab-activate${bulkActionLoading ? ' fab-disabled' : ''}`}
            title="Activate/Deactivate Selected"
        >
            {isActive ? <ActivateIcon className="fab-icon" /> : <DeactivateIcon className="fab-icon" />}
        </Box>
    </>
);

export default FloatingBulkActions;
