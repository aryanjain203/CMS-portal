import { IconSettings } from '@tabler/icons';
import { Fab, IconButton, Tooltip } from '@mui/material';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';

import PreviewIframeDialog from '../PreviewIframeDialog';
import AnimateButton from 'ui-component/extended/AnimateButton';
import ArchieveInstance from '../ArchieveInstance';
import DeleteInstance from '../DeleteInstance';
import InstanceDiffChecker from '../instanceDiffChecker/InstanceDiffChecker';
import DiscardButton from '../DiscardButton';

// project imports

const OpenCloseToggler = ({
    handleSettingToggle,
    handleFilterToggle,
    theme,
    isFilteredInstance,
    previewButton,
    showDiscard,
    isDiffchecker = true
}) => (
    <>
        <div className="sideNavBar">
            <Tooltip title="Settings">
                <Fab
                    component="div"
                    onClick={handleSettingToggle}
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
                    <AnimateButton type="rotate">
                        <IconButton color="inherit" size="large" disableRipple>
                            <IconSettings />
                        </IconButton>
                    </AnimateButton>
                </Fab>
            </Tooltip>

            {isFilteredInstance && (
                <Tooltip title="Filter">
                    <Fab
                        component="div"
                        onClick={handleFilterToggle}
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
                            <FilterAltOutlinedIcon sx={{ color: '#fff' }} />
                        </IconButton>
                    </Fab>
                </Tooltip>
            )}
            <PreviewIframeDialog />
            <ArchieveInstance />
            <DeleteInstance />
            {isDiffchecker && <InstanceDiffChecker />}
            {showDiscard && <DiscardButton />}
        </div>
    </>
);
export default OpenCloseToggler;
