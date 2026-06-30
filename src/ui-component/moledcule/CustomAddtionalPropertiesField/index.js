import { useState, useMemo, useEffect } from 'react';
import PropTypes from 'prop-types';
import { getUISchema } from 'utils/common';
import _merge from 'lodash.merge';
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import './CustomAdditionalPropertiesField.scss';
import ReferenceInstance from 'ui-component/atoms/ReferenceInstance';
import SchemaBuilder from 'ui-component/moledcule/SchemaBuilder';

/**
 * CustomAdditionalPropertyField lets the user define a schema (key + type, nested) and
 * then fill in the values for it. The schema-definition UI is provided by the shared
 * SchemaBuilder component; this component layers a value-entry form on top of the schema
 * SchemaBuilder produces.
 */
const CustomAdditionalPropertyField = (props) => {
    const { onChange, onDropPropertyClick, formContext, formData } = props;

    // Schema built by SchemaBuilder from the defined properties.
    const [unifiedSchema, setUnifiedSchema] = useState({ type: 'object', properties: {} });
    // Values entered against that schema.
    const [currentFormData, setCurrentFormData] = useState(formData || {});

    // Keep the entered values in sync when the field's data is (re)loaded externally.
    useEffect(() => {
        if (formData && Object.keys(formData).length > 0) {
            setCurrentFormData(formData);
        }
    }, [formData]);

    const unifiedUISchema = useMemo(() => _merge({}, getUISchema(unifiedSchema.properties, {})), [unifiedSchema]);

    const handleFormChange = ({ formData: newFormData }) => {
        setCurrentFormData(newFormData);
        onChange?.(newFormData);
    };

    const customFields = {
        j_ref_widget: ReferenceInstance
    };

    return (
        <div className="custom-additional-properties">
            {/* Property Definition Section - Key & Type Selection */}
            <SchemaBuilder embedded formData={formData} onSchemaChange={setUnifiedSchema} onDropPropertyClick={onDropPropertyClick} />

            {/* Form Section - Unified Form for all properties */}
            {Object.keys(unifiedSchema.properties).length > 0 && (
                <div className="property-values-section">
                    <h4 className="section-title">Property Values</h4>
                    <Form
                        schema={unifiedSchema}
                        uiSchema={unifiedUISchema}
                        formData={currentFormData}
                        onChange={handleFormChange}
                        formContext={formContext}
                        validator={validator}
                        fields={customFields}
                    >
                        {/* Hide the default submit button */}
                        <button type="submit">Submit</button>
                    </Form>
                </div>
            )}
        </div>
    );
};

CustomAdditionalPropertyField.propTypes = {
    onChange: PropTypes.func,
    onDropPropertyClick: PropTypes.func,
    formContext: PropTypes.shape({}),
    formData: PropTypes.shape({})
};

export default CustomAdditionalPropertyField;
