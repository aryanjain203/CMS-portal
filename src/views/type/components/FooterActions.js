import React from 'react';
import { Link } from 'react-router-dom';
import { Box } from '@mui/material';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import AddIcon from '@mui/icons-material/Add';

const FooterActions = ({
    loading,
    client,
    type,
    typeSchema,
    userData,
    hasBulkCreatePermissionFn,
    showArchivedInstance,
    setShowArchivedInstance,
    showPublishedOnly,
    setShowPublishedOnly,
    checkingPublishedStatus
}) => (
    <div className="footerBottom">
        <div className="button_container">
            <Button variant="contained" className="btn button1 create-btn" disabled={loading}>
                <Link to={`/${client}/${type}/create-instance`}>
                    <i>
                        <AddIcon />
                    </i>
                    Create Type Instance
                </Link>
            </Button>
            {userData.role !== 'isEditor' && (
                <Button variant="contained" className="btn button2" disabled={loading}>
                    <Link to={`/${client}/${type}/edit/${typeSchema.id}`}>Edit Type</Link>
                </Button>
            )}
            {hasBulkCreatePermissionFn(userData, client, type) && (
                <Button variant="contained" className="ml-16 btn button1 create-btn" disabled={loading}>
                    <Link state={{ schema: typeSchema }} to={`/${client}/${type}/batch-create/${typeSchema.id}`}>
                        <i>
                            <AddIcon />
                        </i>{' '}
                        Create bulk instances
                    </Link>
                </Button>
            )}
        </div>

        <div>
            <FormControlLabel
                control={
                    <Switch
                        checked={showArchivedInstance}
                        name="showArchived"
                        onChange={(ev) => setShowArchivedInstance(ev.target.checked)}
                    />
                }
                label={showArchivedInstance ? 'Hide archived instances' : 'Show archived instances'}
            />
            <FormControlLabel
                control={
                    <Switch
                        checked={showPublishedOnly}
                        name="showPublishedOnly"
                        onChange={(ev) => setShowPublishedOnly(ev.target.checked)}
                        disabled={checkingPublishedStatus}
                    />
                }
                label={showPublishedOnly ? 'Show all instances' : 'Show published only'}
                sx={{ ml: 2 }}
            />
        </div>
    </div>
);

export default FooterActions;
