import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import getUniqueId from 'utils/helper';

const CheckBox = (props) => {
    const { label, id, isChecked: initalyChecked, value, OnChange, name } = props;
    const [isChecked, setIsChecked] = useState(false);

    useEffect(() => setIsChecked(initalyChecked), [initalyChecked]);

    const handleOnChange = () => {
        OnChange(!isChecked);
        setIsChecked(!isChecked);
    };

    return (
        <div className="checkbox">
            <input
                type="checkbox"
                id={id || getUniqueId()}
                name={name || 'checkbox'}
                value={value}
                checked={isChecked}
                onChange={handleOnChange}
            />
            {label || 'checkBox'}
        </div>
    );
};

export default CheckBox;
CheckBox.propTypes = {
    label: PropTypes.string,
    id: PropTypes.string,
    isChecked: PropTypes.bool,
    value: PropTypes.bool,
    OnChange: PropTypes.func.isRequired,
    name: PropTypes.string
};
CheckBox.defaultProps = {
    label: '',
    id: '',
    isChecked: false,
    value: '',
    name: ''
};
