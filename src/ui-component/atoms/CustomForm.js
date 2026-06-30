/* eslint-disable camelcase */
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import PropTypes from 'prop-types';
import _merge from 'lodash.merge';

import { getUISchema, deepTraverseObject, getSchemaNodeByPath, cleanEmptyData } from 'utils/common';
import ErrorListTemplate from './ErrorListTemplate';
import { customFields } from './FormWidgets';
import { RootInstanceContext } from './context';
import { useSnackbar } from 'notistack';
import { useContext } from 'react';

const CustomForm = (props) => {
    const rootInstanceContext = useContext(RootInstanceContext);
    const { enqueueSnackbar } = useSnackbar();
    const { contextInfo: { instanceSchema, isInheritForm } = {} } = rootInstanceContext;
    const { disableAllFields, formData, schema, onSubmit, onChange, onFocus, onError, children, uiSchema = {}, formClassName } = props;
    // const [mainFormData, setMainFormData] = useState(formData);
    if (!schema) {
        return null;
    }

    const checkForDuplicateJrefInstance = (arr = [], propertyName = '') => {
        let throwError = false;
        const duplicacyCheckMap = {};
        arr.forEach((item = {}, index) => {
            if (item && item.j_ref) {
                const { client, type, id, overrides: { j_json: { j_merge_id = '' } = {} } = {} } = item.j_ref || {};
                if (client && type && id) {
                    const key = `${client}@${type}@${id}`;
                    if (duplicacyCheckMap[key]) {
                        duplicacyCheckMap[key].mergeIds.push(j_merge_id);
                    } else {
                        duplicacyCheckMap[key] = { mergeIds: [j_merge_id], index };
                    }
                }
            }
        });
        Object.keys(duplicacyCheckMap).forEach((key) => {
            const map = {};
            const { mergeIds = [], index } = duplicacyCheckMap[key];
            if (mergeIds.length > 1) {
                mergeIds.forEach((id) => {
                    if (!id) {
                        throwError = true;
                        const message = `Error: Empty MergeID at [${propertyName}.${index}]! Item Name/ID is mandatory for references in a list/array, Please add unique Item Name/ID to proceed.`;
                        enqueueSnackbar(message, {
                            variant: 'error'
                        });
                    } else if (map[id]) {
                        throwError = true;
                        const message = `Error: Duplicate MergeID at [${propertyName}.${index}]! Empty MergeID! Item Name/ID is mandatory for references in a list/array, Please add unique Item Name/ID at ${propertyName}'s index ${index} to proceed.`;
                        enqueueSnackbar(message, {
                            variant: 'error'
                        });
                    } else {
                        map[id] = 1;
                    }
                });
            }
        });
        return throwError;
    };

    const checkForDuplicateMergeIds = (list = [], propertyName) => {
        const map = {};
        let throwError = false;
        list.forEach((item = {}, index) => {
            if (item && item.j_ref) {
                const { overrides: { j_json: { j_merge_id = '' } = {} } = {} } = item.j_ref || {};
                if (!j_merge_id) {
                    // do nothing
                } else if (map[j_merge_id]) {
                    map[j_merge_id].count += 1;
                } else {
                    map[j_merge_id] = { count: 1, index };
                }
            }
        });
        Object.keys(map).forEach((key) => {
            if (map[key].count > 1) {
                throwError = true;
                const message = `Error: instance at "${propertyName}.${map[key].index}" present more than once in the list! Item Name/ID is mandatory for references in a list/array, Please add unique Item Name/ID to proceed.`;
                enqueueSnackbar(message, {
                    variant: 'error'
                });
            }
        });
        return throwError;
    };

    const submitHandler = async (data, e) => {
        console.log('data', data);
        data.formData = cleanEmptyData(data.formData);
        console.log('data after cleanEmptyData', data);
        let throwError = false;
        deepTraverseObject(data.formData, {
            matchValueType: 'array',
            matchCB: (obj, key, currentPath) => {
                const schemaToUse = isInheritForm ? instanceSchema : schema;
                const pathToUse = isInheritForm ? currentPath.replace('j_ref.overrides.j_json.', '') : currentPath;
                const arraySchemaNode = getSchemaNodeByPath(schemaToUse, pathToUse);
                const enableArrayOverride = arraySchemaNode?.j_merge_array_strategy === 'id_based_merge';
                if (!enableArrayOverride) {
                    return;
                }
                // Keep both checks: one enforces global j_merge_id uniqueness in the list,
                // the other validates duplicate/empty merge IDs for the same j_ref instance.
                throwError = throwError || checkForDuplicateMergeIds(obj[key], key);
                throwError = throwError || checkForDuplicateJrefInstance(obj[key], key);
            }
        });
        if (throwError) {
            onError('duplicate merge id error');
        } else {
            onSubmit(data, e);
        }
    };

    const onChangeHandler = (data, e) => {
        onChange(data, e);
        // setMainFormData(data.formData);
    };

    const errorHandler = (err) => {
        console.log(`error  ${err}`);
        onError(err);
    };

    const customErrors = (errors) =>
        errors.map((error) => {
            if (error.property === '.email') {
                error.message = 'please enter a vaild EmailId';
            }
            return error;
        });

    const UISchema = _merge({}, getUISchema(schema.properties), uiSchema);
    if (disableAllFields) UISchema['ui:disabled'] = true;

    return (
        <div className="customForm">
            <Form
                // formContext={{ formData: mainFormData }}
                schema={schema}
                formData={formData}
                classNames="sortableTreeClass"
                uiSchema={UISchema}
                validator={validator}
                onFocus={onFocus}
                onSubmit={submitHandler}
                onChange={onChangeHandler}
                onError={errorHandler}
                ErrorList={ErrorListTemplate}
                transformErrors={customErrors}
                fields={customFields}
                className={formClassName}
            >
                {children}
            </Form>
        </div>
    );
};

CustomForm.propTypes = {
    formData: PropTypes.shape({}),
    schema: PropTypes.shape({ properties: PropTypes.shape({}) }),
    uiSchema: PropTypes.shape({}),
    onSubmit: PropTypes.func,
    onChange: PropTypes.func,
    onError: PropTypes.func,
    children: PropTypes.node,
    formClassName: PropTypes.string
};
CustomForm.defaultProps = {
    formClassName: '',
    formData: {},
    schema: null,
    uiSchema: null,
    onSubmit: () => {},
    onChange: () => {},
    onError: () => {},
    children: null
};

export default CustomForm;
