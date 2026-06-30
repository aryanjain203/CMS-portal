import PropTypes from 'prop-types';
import { Grid, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import SubCard from 'ui-component/cards/SubCard';

const TypeInstanceVersionDropdown = (props) => {
    const { versions, selectedId, onSelectVersion, formatVersionLabel, labelId, selectId, disableSetCurrentVersion, onSetCurrentVersion } =
        props;
    const handleChange = (event) => {
        const id = event?.target?.value;
        const index = (versions || []).findIndex((version) => version?.id === id);
        const version = index >= 0 ? versions[index] : null;
        onSelectVersion?.({ version, index });
    };

    const menuItems = (versions || []).map((version, i) => {
        if (!version) return null;
        const { id } = version;
        return (
            <MenuItem key={id} value={id}>
                {formatVersionLabel ? formatVersionLabel(version, i) : id}
            </MenuItem>
        );
    });

    return (
        <Grid item xs={12}>
            <SubCard>
                <FormControl fullWidth>
                    <InputLabel id={labelId}>Versions</InputLabel>
                    <Select labelId={labelId} id={selectId} value={selectedId ?? ''} label="Select Version" onChange={handleChange}>
                        {menuItems}
                    </Select>
                </FormControl>
                <div style={{ marginTop: 8 }}>
                    <button
                        type="button"
                        name="save version"
                        className="btn-info btn full-width no-margin mb-16"
                        disabled={disableSetCurrentVersion}
                        onClick={onSetCurrentVersion}
                    >
                        &#8595;<span className="ml-2">Set as Current version</span>
                    </button>
                </div>
            </SubCard>
        </Grid>
    );
};

TypeInstanceVersionDropdown.propTypes = {
    versions: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })),
    selectedId: PropTypes.string,
    onSelectVersion: PropTypes.func,
    formatVersionLabel: PropTypes.func,
    labelId: PropTypes.string,
    selectId: PropTypes.string,
    disableSetCurrentVersion: PropTypes.bool,
    onSetCurrentVersion: PropTypes.func
};

TypeInstanceVersionDropdown.defaultProps = {
    versions: [],
    selectedId: '',
    onSelectVersion: () => {},
    formatVersionLabel: null,
    labelId: 'demo-simple-select-label',
    selectId: 'demo-simple-select',
    disableSetCurrentVersion: false,
    onSetCurrentVersion: () => {}
};

export default TypeInstanceVersionDropdown;
