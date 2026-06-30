import { IconButton, Tooltip, Button } from '@mui/material';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import InfoIcon from '@mui/icons-material/Info';
import './RenderType.scss';

const WarningPopUp = ({ isNotificationExpanded, setIsNotificationExpanded, FilterWarning }) => (
    <div className="filter-notification-container">
        {isNotificationExpanded ? (
            <div className="filter-notification-expanded">
                <div className="filter-notification-header">
                    <InfoIcon className="filter-notice-icon" />
                    <strong>Filter Notice</strong>
                    <div className="filter-notification-spacer">
                        <IconButton size="small" onClick={() => setIsNotificationExpanded(false)} aria-label="minimize">
                            <ExpandLessIcon fontSize="small" />
                        </IconButton>
                    </div>
                </div>
                <div className="filter-notification-content">
                    <p className="filter-notification-message">{FilterWarning}</p>
                </div>
                <div className="filter-notification-footer">
                    <Button variant="text" size="small" onClick={() => setIsNotificationExpanded(false)} className="filter-dismiss-btn">
                        Dismiss
                    </Button>
                </div>
            </div>
        ) : (
            <Tooltip title="Filter notification">
                <IconButton
                    className="filter-notification-toggle-btn"
                    onClick={() => setIsNotificationExpanded(true)}
                    aria-label="show filter notification"
                >
                    <InfoIcon />
                </IconButton>
            </Tooltip>
        )}
    </div>
);
export default WarningPopUp;
