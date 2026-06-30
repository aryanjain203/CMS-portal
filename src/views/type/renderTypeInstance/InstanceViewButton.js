import { PUBLISHED, DRAFTS } from 'utils/constants';
import { Grid } from '@mui/material';
import SubCard from 'ui-component/cards/SubCard';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import PropTypes from 'prop-types';

const InstanceViewButtons = (props) => {
    const { instanceView, getPublishedOrDraftedVersion, hasPublishedInstance } = props;
    return (
        <Grid item xs={12}>
            <SubCard title="Views">
                <div className="toggle_btn">
                    <ToggleButtonGroup color="primary" value={instanceView} exclusive onChange={getPublishedOrDraftedVersion}>
                        <ToggleButton disabled={instanceView === DRAFTS} value={DRAFTS}>
                            Draft
                        </ToggleButton>
                        {hasPublishedInstance && (
                            <ToggleButton disabled={instanceView === PUBLISHED} value={PUBLISHED}>
                                Published
                            </ToggleButton>
                        )}
                    </ToggleButtonGroup>
                </div>
            </SubCard>
        </Grid>
    );
};

InstanceViewButtons.propTypes = {
    instanceView: PropTypes.string,
    getPublishedOrDraftedVersion: PropTypes.func,
    hasPublishedInstance: PropTypes.bool
};
InstanceViewButtons.defaultProps = {
    instanceView: DRAFTS,
    getPublishedOrDraftedVersion: () => {},
    hasPublishedInstance: false
};

export default InstanceViewButtons;
