import { useState } from 'react';
import { MenuItem, Select } from '@mui/material';
import SubCard from 'ui-component/cards/SubCard';
import { FormControl, InputLabel } from '@material-ui/core';
import PropTypes from 'prop-types';

const InstanceListDropdown = (props) => {
    const { instanceList = [], onChange } = props;
    const [selectedInstance, setSelectedInstance] = useState({});

    const menuItems = instanceList.map(({ j_meta: meta, id, j_archived: jArchived }, i) => {
        if (meta && jArchived !== 'true') {
            const { displayName } = meta;
            return (
                <MenuItem key={id} value={id}>
                    {displayName}
                </MenuItem>
            );
        }
        return undefined;
    });
    const onChangeHandler = ({ target: { value: id } = {} }) => {
        const selectedInstance = instanceList.find((instance, i) => {
            if (instance.id === id) {
                return true;
            }
            return false;
        });
        setSelectedInstance(selectedInstance);
        onChange(selectedInstance);
    };

    return (
        <SubCard title="select type instance">
            <FormControl fullWidth>
                <InputLabel id="select-version-label">Select Instance</InputLabel>
                <Select
                    labelId="demo-simple-select-label"
                    id="demo-simple-select"
                    value={selectedInstance.id || ''}
                    label="Select Instance"
                    onChange={onChangeHandler}
                >
                    {menuItems}
                </Select>
            </FormControl>
        </SubCard>
    );
};

InstanceListDropdown.propTypes = {
    instanceList: PropTypes.shape([]),
    onChange: PropTypes.func
};
InstanceListDropdown.defaultProps = {
    instanceList: [],
    onChange: () => {}
};

export default InstanceListDropdown;
