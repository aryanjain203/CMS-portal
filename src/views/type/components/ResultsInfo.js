import React from 'react';
import { Box, Typography } from '@mui/material';

const ResultsInfo = ({ filteredCount, totalCount, showPublishedOnly, publishedCount, selectedCount, checkingPublishedStatus }) => (
    <Box sx={{ mb: 1 }}>
        <Typography variant="caption" color="text.secondary">
            {`Showing ${filteredCount} of ${totalCount} instances`}
            {showPublishedOnly ? ` (${publishedCount} published)` : ''}
            {selectedCount > 0 ? ` • ${selectedCount} selected` : ''}
            {checkingPublishedStatus ? ' • Checking published status...' : ''}
        </Typography>
    </Box>
);

export default ResultsInfo;
