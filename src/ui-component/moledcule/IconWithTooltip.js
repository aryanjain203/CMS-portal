import CompareIcon from '@mui/icons-material/Compare';
import { Fab, IconButton, Tooltip } from '@mui/material';
import OpenWithIcon from '@mui/icons-material/OpenWith';
import UnarchiveIcon from '@mui/icons-material/Unarchive';
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded';
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded';

const IconWithTooltip = (props) => {
    const { iconName, TooltipMessage = '', setOpen = () => {} } = props;

    const handleOpen = () => {
        setOpen(true);
    };

    const getIconComponent = () => {
        switch (iconName) {
            case 'compare':
                return CompareIcon;
            case 'openWith':
                return OpenWithIcon;
            case 'delete':
                return DeleteForeverRoundedIcon;
            case 'archieve':
                return ArchiveRoundedIcon;
            case 'unarchieve':
                return UnarchiveIcon;

            default:
                return DeleteForeverRoundedIcon;
        }
    };
    const Icon = getIconComponent();

    return (
        <Tooltip title={TooltipMessage}>
            <Fab
                component="div"
                onClick={handleOpen}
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
                    <Icon sx={{ color: '#fff' }} />
                </IconButton>
            </Fab>
        </Tooltip>
    );
};

export default IconWithTooltip;
