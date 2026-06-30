import Proptypes from 'prop-types';

const ErrorListTemplate = (props) => {
    const { errors } = props;
    return (
        <div>
            <h4>Custom error list</h4>
            <ul>
                {errors.map((error) => (
                    <li style={{ color: 'red' }} key={error.stack}>
                        {error.stack}
                    </li>
                ))}
            </ul>
        </div>
    );
};

ErrorListTemplate.propTypes = {
    errors: Proptypes.shape([])
};

ErrorListTemplate.defaultProps = {
    errors: []
};

export default ErrorListTemplate;
