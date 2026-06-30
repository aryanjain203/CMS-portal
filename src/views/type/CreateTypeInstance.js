import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

// material-ui
import { Grid } from '@mui/material';
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';

// import instanceSchema from './schema/typeIntstanceSchema';

import { updateTypeInstance } from 'network/lib/typeInstance';
import { getTypeSchema } from 'network/lib/type';
import userSchema from './schema/userSchema';

// project imports

import { gridSpacing } from 'store/constant';

// ==============================|| DEFAULT DASHBOARD ||============================== //

const CreateTypeInstance = () => {
    const [typeSchemaDetails, setTypeSchemaDetails] = useState(null);
    const [typeFilterSchemaDetails, setTypeFilterSchemaDetails] = useState(null);
    const params = useParams();
    const { client, type } = params;

    const getFiltersDetailsForType = () => {
        // #todo need to use the check in schema if the filter is allowed or not for this type
        getTypeSchema(client, `${type}_filters`).then(({ data: resTypeFilterSchema }) => {
            setTypeFilterSchemaDetails(resTypeFilterSchema);
        });
    };

    useEffect(() => {
        getTypeSchema(client, type).then(({ data: resTypeSchema }) => {
            setTypeSchemaDetails(resTypeSchema);
            if (resTypeSchema.j_hasFilters) {
                getFiltersDetailsForType();
            }
        });
    }, []);

    const onFormSubmit = (data) => {
        const { formData = {} } = data;
        // eslint-disable-next-line no-debugger
        // debugger;
        updateTypeInstance(params.client, params.type, formData.id, formData).then((response) => {
            console.log(response);
        });
    };

    const uiSchema = {
        'ui:options': {
            semantic: {
                fluid: true,
                inverted: false,
                errorOptions: {
                    size: 'small',
                    pointing: 'above'
                }
            }
        }
    };

    const validate = (formData, errors) => {
        console.log('called after jschem validations', formData);
        return errors;
    };

    // for changing the default error messages
    const customErrors = (errors) =>
        errors.map((error) => {
            if (error.property === '.email') {
                error.message = 'please enter a vaild EmailId';
            }
            return error;
        });

    const ErrorListTemplate = (props) => {
        const { errors } = props;
        return (
            <div>
                <h2>Custom error list</h2>
                <ul>
                    {errors.map((error) => (
                        <li key={error.stack}>{error.stack}</li>
                    ))}
                </ul>
            </div>
        );
    };

    return (
        <Grid container spacing={gridSpacing}>
            <Grid item xs={12}>
                <div>
                    <p>Current Client : {params.client}</p>
                    <p>Current Type : {params.type}</p>
                    {/* #todo we might need to make a common Form Template , Inorder to do reflect common changes throughout website  */}
                    <Form
                        schema={userSchema}
                        formData={{}}
                        uiSchema={uiSchema}
                        validator={validator}
                        validate={validate}
                        transformErrors={customErrors}
                        ErrorList={ErrorListTemplate}
                        liveValidate
                        noHtml5Validate
                        onSubmit={onFormSubmit}
                        onError={(err) => {
                            console.log(`error  ${err}`);
                        }}
                    />
                </div>
            </Grid>
        </Grid>
    );
};

export default CreateTypeInstance;
