import JSONInput from 'react-json-editor-ajrm';
import PropTypes from 'prop-types';
import Grid from '@mui/material/Grid';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const OverrideInput = ({ formData, onChange }) => (
    <Grid container spacing={2}>
        <Grid item xs={12}>
            <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />} id="overrideInput">
                    <Grid item xs={12}>
                        <div className="MuiBox-root css-636293">
                            <h5 className="MuiTypography-root MuiTypography-h5 css-biawho-MuiTypography-root">Reference Overrides (Old)</h5>
                            <hr className="MuiDivider-root MuiDivider-fullWidth css-1bs7d5u-MuiDivider-root" />
                        </div>
                        <h6
                            className="MuiTypography-root MuiTypography-subtitle2 css-y2mla6-MuiTypography-root"
                            style={{ color: '#9e9e9e', fontSize: '0.75rem', fontWeight: 400 }}
                        >
                            Override referenced instance fields values
                        </h6>
                    </Grid>
                </AccordionSummary>
                <AccordionDetails>
                    <JSONInput
                        placeholder={formData || {}}
                        onChange={(option) => {
                            onChange(option.jsObject);
                        }}
                        height="200px"
                        width="100%"
                    />
                </AccordionDetails>
            </Accordion>
        </Grid>
    </Grid>
);

OverrideInput.propTypes = {
    formData: PropTypes.shape({}),
    onChange: PropTypes.func
};

OverrideInput.defaultProps = {
    formData: {},
    onChange: () => {}
};

export default OverrideInput;
