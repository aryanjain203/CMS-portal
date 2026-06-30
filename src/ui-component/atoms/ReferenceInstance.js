/* eslint-disable camelcase */
import { getTypeInstanceByFilters } from 'network/lib/typeInstance';
import _merge from 'lodash.merge';
import _get from 'lodash.get';

import PropTypes from 'prop-types';
import { useState, useEffect, useContext, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Grid from '@mui/material/Grid';
import { deepTraverseObject, getClientDisplayName, getSchemaNodeByPath, getUISchema, pruneSchema } from 'utils/common';
import { getTypeSchema } from 'network/lib/type';
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import ErrorListTemplate from './ErrorListTemplate';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Button from '@mui/material/Button';
import { FormControlLabel, Switch } from '@mui/material';
import { useParams } from 'react-router';
import './ReferenceInstance.scss';
import { RootInstanceContext } from './context';
import { customFields } from './FormWidgets';

const ReferenceInstance = (props) => {
    const rootInstanceContext = useContext(RootInstanceContext);
    const { contextInfo: { isInstanceUpdateRequest, instanceSchema: parentInstanceSchema = {} } = {} } = rootInstanceContext;
    const {
        idSchema: { $id = '' },
        formContext = {},
        formData = {},
        onChange,
        schema = {},
        isArrayChild,
        uiSchema: { path } = {}
    } = props;
    let enableArrayOverride = false;
    if (isArrayChild && path) {
        const schemaNode = getSchemaNodeByPath(parentInstanceSchema, path);
        enableArrayOverride = schemaNode?.j_merge_array_strategy === 'id_based_merge';
    }
    const [, , rootIndex] = $id.match(/^(root\w*_)(\w*)(_\d*)(_j_ref)$/) || [];
    const [showOnlyOverriddenFields, setShowOnlyOverriddenFields] = useState(true);

    const { properties: { j_ref_rules = {} } = {}, allowedSources = [], disableOverrideFields = false } = schema;
    const { isOverride } = formContext;
    const { overrides: { j_json: { j_merge_id: jMergeID = '' } = {} } = {} } = formData;
    const [mergeId, setMergeId] = useState(jMergeID);
    const [parentInstanceMergeIDs, setParentInstanceMergeIDs] = useState({});
    const userData = useSelector((state) => state.user);
    const params = useParams();
    const { id: URL_PARAMS_ID } = params;

    const { clients: CLIENTS_LIST, type: DEFAULT_CLIENT } = userData;

    const { enqueueSnackbar } = useSnackbar();

    const [clients, setClients] = useState([]);
    const [clientsMap, setClientsMap] = useState({});

    const [types, setTypes] = useState([]);
    const [typesMap, setTypesMap] = useState({});

    const [instanceList, setInstanceList] = useState([]);
    const [instanceIdsMap, setInstanceIdsMap] = useState({});

    const [instanceSchema, setInstanceSchema] = useState({ j_json_schema: {} });
    const [refResponse, setRefResponse] = useState({
        searchBy: 'id',
        client: '',
        type: '',
        id: '',
        searchInSelf: false,
        multipleResults: false,
        multipleResultsLimit: null,
        filters: {},
        overrides: { j_json: {} },
        itemName: '',
        j_merge_strategy: ''
    });
    const [mergeStrategy, setMergeStrategy] = useState('merge');
    const [arrayInsertPosition, setArrayInsertPosition] = useState(0);
    const createMergeIdMap = useCallback(
        (data) => {
            const parentItems = _get(data, path, []);
            const map = {};
            parentItems.forEach((item) => {
                const { id, j_meta: { displayName = '' } = {}, j_json: { j_merge_id } = {} } = item || {};
                const key = `${id}`;
                if (map[key]) {
                    map[key].mergeIds.push(j_merge_id);
                } else {
                    map[key] = { mergeIds: [j_merge_id], displayName };
                }
            });
            setParentInstanceMergeIDs(map);
        },
        [path]
    );

    useEffect(() => {
        const { contextInfo: { isInheritForm, parentData = {} } = {} } = rootInstanceContext || {};
        if (isInheritForm && isArrayChild) {
            createMergeIdMap(parentData);
        }
    }, [isArrayChild, createMergeIdMap, rootInstanceContext]);

    useEffect(() => {
        if (refResponse) {
            const { overrides: { j_json: { j_position: position, j_merge_strategy: mergeStrategry } = {} } = {} } = refResponse;
            setMergeStrategy(mergeStrategry || 'merge');
            setArrayInsertPosition(position);
        }
    }, [refResponse]);

    const getClientsList = () => {
        const clientKeys = Object.keys(CLIENTS_LIST);
        const schemaClientKeys = Object.keys(j_ref_rules);

        const clientsMap = {};

        let selectedClientKeys = schemaClientKeys && schemaClientKeys.length ? schemaClientKeys : clientKeys;

        // allowedSources defined and non-empty → restrict to only those clients
        if (allowedSources && allowedSources.length > 0) {
            const allowedClientIds = new Set(allowedSources.map((s) => s.client));
            selectedClientKeys = selectedClientKeys.filter((key) => allowedClientIds.has(key));
        }

        const clientsList = selectedClientKeys.reduce((acc, key) => {
            if (userData.admin || (CLIENTS_LIST[key] && (CLIENTS_LIST[key].admin || CLIENTS_LIST[key].directAccess))) {
                const clientTitle = getClientDisplayName(key, CLIENTS_LIST);
                acc.push({ id: key, title: clientTitle });
                clientsMap[key] = clientTitle;
            }
            return acc;
        }, []);

        setClients(clientsList || []);
        setClientsMap(clientsMap);
    };

    const getTypesList = () => {
        const finalSelectedClient = refResponse.client || DEFAULT_CLIENT;
        const schemaSelectedClientRules = j_ref_rules[finalSelectedClient];

        // Determine which types allowedSources permits for the selected client.
        // null  → no restriction from allowedSources (show all / defer to j_ref_rules)
        // Set   → only these type ids are allowed
        let allowedTypeIds = null;
        if (allowedSources && allowedSources.length > 0) {
            const allowedSourceEntry = allowedSources.find((s) => s.client === finalSelectedClient);
            if (allowedSourceEntry) {
                if (allowedSourceEntry.types && allowedSourceEntry.types.length > 0) {
                    allowedTypeIds = new Set(allowedSourceEntry.types);
                }
                // entry exists but no types specified → show all types for this client (allowedTypeIds stays null)
            }
        }

        const {
            details: {
                j_json: { navigation = {} }
            }
        } = CLIENTS_LIST[finalSelectedClient];
        const typeList = [];
        const typesMap = {};

        const isTypeAllowed = (typeId) => allowedTypeIds === null || allowedTypeIds.has(typeId);

        if (schemaSelectedClientRules && schemaSelectedClientRules.directory && schemaSelectedClientRules.directory.length) {
            schemaSelectedClientRules.directory.forEach((directoryName) => {
                deepTraverseObject(navigation, {
                    matchKey: 'isDirectory',
                    matchCB: (obj, key) => {
                        if (obj.title && directoryName && obj.children && obj.title.toLowerCase() === directoryName.toLowerCase()) {
                            deepTraverseObject(obj.children, {
                                matchKey: 'isType',
                                matchCB: (obj, key) => {
                                    if (obj[key] === true && isTypeAllowed(obj.id)) {
                                        typeList.push(obj);
                                        typesMap[obj.id] = obj.title;
                                    }
                                }
                            });
                        }
                    }
                });
            });
        } else {
            deepTraverseObject(navigation, {
                matchKey: 'isType',
                matchCB: (obj, key) => {
                    if (obj[key] === true) {
                        if (schemaSelectedClientRules) {
                            const selectedClientTypes = schemaSelectedClientRules.types;
                            if (
                                selectedClientTypes &&
                                selectedClientTypes.length &&
                                selectedClientTypes.includes(obj.id) &&
                                isTypeAllowed(obj.id)
                            ) {
                                typeList.push(obj);
                                typesMap[obj.id] = obj.title;
                            }
                        } else if (isTypeAllowed(obj.id)) {
                            typeList.push(obj);
                            typesMap[obj.id] = obj.title;
                        }
                    }
                }
            });
        }

        setTypes(typeList);
        setTypesMap(typesMap);
    };

    const getTypeInstanceListAndSchemaFn = () => {
        const getTypeInstanceSchema = getTypeSchema(refResponse.client, refResponse.type, { resolve_refs: true });
        const getTypeInstances = getTypeInstanceByFilters(refResponse.client, refResponse.type, { search_in_self: true });

        Promise.all([getTypeInstances, getTypeInstanceSchema])
            .then(([{ data: resTypeInstanceList }, { data: resTypeInstanceSchema } = {}]) => {
                const instanceIdsMap = {};
                const getCreatedTime = (instance) => {
                    const createdValue = instance?.j_created || instance?.j_createdAt || instance?.createdAt;
                    const parsedDate = createdValue ? new Date(createdValue).getTime() : 0;
                    return Number.isNaN(parsedDate) ? 0 : parsedDate;
                };

                const sortedInstances = [...(resTypeInstanceList || [])]
                    .filter((instance) => instance.id !== URL_PARAMS_ID)
                    .sort((first, second) => getCreatedTime(second) - getCreatedTime(first));

                const updateInstanceList = sortedInstances.reduce((acc, instance) => {
                    const displayName = instance.j_meta ? instance.j_meta.displayName : '';
                    instanceIdsMap[instance.id] = displayName;
                    acc.push({ id: instance.id, title: displayName });
                    return acc;
                }, []);
                setInstanceList(updateInstanceList);
                setInstanceIdsMap(instanceIdsMap);
                setInstanceSchema(resTypeInstanceSchema);
            })
            .catch((err) => {
                const { data = {} } = err.response || {};
                enqueueSnackbar(`Error while getting instances : ${data.message || err.message}`, {
                    variant: 'error'
                });
            });
    };

    const customErrors = (errors) =>
        errors.map((error) => {
            if (error.property === '.email') {
                error.message = 'please enter a vaild EmailId';
            }
            return error;
        });

    const disableFormButton = {
        'ui:submitButtonOptions': {
            norender: true
        }
    };

    useEffect(() => {
        setRefResponse({ ...formData, overrides: formData.overrides || {} });
    }, [formData]);

    useEffect(() => {
        getClientsList();
        getTypesList();
        if (refResponse.client && refResponse.type) {
            getTypeInstanceListAndSchemaFn();
        }
    }, [refResponse.client, refResponse.type]);

    const { overrides: { j_json: instanceJson = {} } = {} } = formData || {};

    let UISchema;
    const finalSchema =
        isInstanceUpdateRequest && showOnlyOverriddenFields
            ? pruneSchema(instanceSchema.j_json_schema, instanceJson || {})
            : instanceSchema.j_json_schema;
    if (instanceSchema && instanceSchema.j_json_schema) {
        UISchema = _merge({}, { ...getUISchema(instanceSchema.j_json_schema.properties), ...disableFormButton }, {});
    }

    const discardInsertMergeId = (mergeId) => {
        const { id } = refResponse;
        const key = `${id}`;
        if (!parentInstanceMergeIDs[key]) {
            return false;
        }
        const { mergeIds = [] } = parentInstanceMergeIDs[key];

        if (!mergeId || (mergeIds.length > 0 && mergeIds.includes(mergeId))) {
            const message = `${rootIndex}: merge id already present in parent instance, please provide different merge id`;
            enqueueSnackbar(message, {
                variant: 'error'
            });
            return true;
        }

        return false;
    };

    const onBlur = (key, value) => {
        const obj = { ...refResponse };
        if (key === 'j_merge_id') {
            const { overrides = {} } = obj;
            if (mergeStrategy === 'insert' && isOverride && isArrayChild && discardInsertMergeId(value)) {
                const { j_json: { [key]: oldValue } = {} } = overrides;
                setMergeId(oldValue);
                return;
            }
            overrides.j_json = {
                ...overrides.j_json,
                [key]: value
            };
        }
        setRefResponse(obj);
        onChange(obj);
    };

    const handleOnChange = (key, value) => {
        if (key === 'j_merge_id' && mergeStrategy === 'insert') {
            setMergeId(value);
            return;
        }
        const obj = { ...refResponse };
        if (key === 'j_merge_id') {
            const { overrides = {} } = obj;
            setMergeId(value);
            overrides.j_json = {
                ...overrides.j_json,
                [key]: value
            };
        } else if (key === 'j_merge_strategy' || key === 'j_position') {
            const { overrides = {} } = obj;
            overrides.j_json = {
                ...overrides.j_json,
                [key]: value
            };

            if (key === 'j_position') {
                setArrayInsertPosition(value);
            }
            if (key === 'j_merge_strategy') {
                setMergeStrategy(value);
                if (value === 'insert') {
                    setMergeId('');
                }
            }
        } else {
            obj[key] = value;
        }
        setRefResponse(obj);
        onChange(obj);
    };

    const getMergeIdsForDropDown = () => {
        let parentMergeIds = [];
        const { id } = refResponse;
        if (id) {
            const key = `${id}`;
            const parentInstance = parentInstanceMergeIDs[key] || {};
            const { mergeIds = [] } = parentInstance;
            parentMergeIds = mergeIds;
            if (parentMergeIds.length > 1) {
                return parentMergeIds;
            }
        }
        return [];
    };

    const getArrayIdComonponent = () => {
        let parentMergeIds = [];

        let width = 11;
        if (isOverride) {
            width = mergeStrategy === 'insert' ? 4 : 6;
            if (['merge', 'remove', 'replace'].includes(mergeStrategy)) {
                parentMergeIds = getMergeIdsForDropDown();
            }
        }
        const key = 'j_merge_id';
        const label = 'Item Name/ID';
        let component;
        if (isOverride && parentMergeIds.length > 0) {
            component = (
                <>
                    <InputLabel id="demo-simple-select-label">{label}</InputLabel>
                    <Select
                        label="select MergeIds"
                        value={mergeId}
                        onChange={(ev) => {
                            handleOnChange(key, ev.target.value);
                        }}
                    >
                        {parentMergeIds.map((item) => (
                            <MenuItem key={item} value={item}>
                                {item}
                            </MenuItem>
                        ))}
                    </Select>
                </>
            );
        } else {
            component = (
                <TextField
                    label={label}
                    value={mergeId}
                    onBlur={(ev) => onBlur(key, ev.target.value)}
                    onChange={(ev) => {
                        handleOnChange(key, ev.target.value);
                    }}
                />
            );
        }

        // here we need to show dropdown or mergeIds, when user selects an instance which is already present in parent array more than once and
        return (
            <>
                <Grid item xs={width}>
                    <FormControl className="itemNameFormControl" style={{ width: '100%', marginBottom: 20, marginTop: 10 }}>
                        {component}
                    </FormControl>
                </Grid>
                {!isOverride && <Grid item xs={1} />}
            </>
        );
    };
    const getInsertPositionComponent = () => {
        if (!isArrayChild || mergeStrategy !== 'insert') {
            return '';
        }

        return (
            <Grid key={$id} item xs={4}>
                <FormControl className="itemNameFormControl" style={{ width: '100%', marginBottom: 20, marginTop: 10 }}>
                    <TextField
                        label="set insert position"
                        value={arrayInsertPosition}
                        onChange={(ev) => {
                            handleOnChange('j_position', ev.target.value);
                        }}
                        required
                    />
                </FormControl>
            </Grid>
        );
    };

    const getOverridesDropDown = () => {
        if (!isOverride) {
            return null;
        }
        if (isArrayChild && !enableArrayOverride) {
            return null;
        }
        let width = 11;
        if (isArrayChild) {
            width = mergeStrategy === 'insert' ? 4 : 6;
        }
        return (
            <>
                <Grid item xs={width}>
                    <FormControl style={{ width: '100%', marginBottom: 20, marginTop: 10 }}>
                        <InputLabel id="demo-simple-select-label">Override Strategy</InputLabel>
                        <Select
                            id="box-selected-by-merge-strategy"
                            label="Merge Strategy"
                            value={mergeStrategy}
                            onChange={(ev) => {
                                handleOnChange(`j_merge_strategy`, ev.target.value);
                            }}
                        >
                            <MenuItem value="merge">Merge</MenuItem>
                            <MenuItem value="replace">Replace</MenuItem>
                            <MenuItem value="remove">Remove</MenuItem>
                            {isArrayChild && <MenuItem value="insert">Insert New</MenuItem>}
                        </Select>
                    </FormControl>
                </Grid>
                {!isArrayChild && <Grid xs={1} />}
                {getInsertPositionComponent()}
            </>
        );
    };

    const getShowOnlyOverriddenFieldsToggle = () =>
        isInstanceUpdateRequest && (
            <div style={{ display: 'flex', justifyContent: 'end' }}>
                <FormControlLabel
                    control={
                        <Switch
                            checked={showOnlyOverriddenFields}
                            name="isActive"
                            onChange={(e) => {
                                e.stopPropagation();
                                setShowOnlyOverriddenFields(!showOnlyOverriddenFields);
                            }}
                        />
                    }
                    label="show Only Overridden Fields"
                />
                <hr className="MuiDivider-root MuiDivider-fullWidth css-1bs7d5u-MuiDivider-root" />
            </div>
        );

    const renderReferenceOverrides = () => {
        if (disableOverrideFields || refResponse.multipleResults) {
            return null;
        }

        return (
            <Grid item xs={12}>
                <Accordion>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />} id="overrideInput">
                        <Grid item xs={12}>
                            <div className="MuiBox-root css-636293">
                                <h5 className="MuiTypography-root MuiTypography-h5 css-biawho-MuiTypography-root">Reference Overrides</h5>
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
                        {getShowOnlyOverriddenFieldsToggle()}
                        <div className="customForm">
                            <Form
                                formContext={{ isOverride: true }}
                                schema={finalSchema}
                                uiSchema={UISchema}
                                validator={validator}
                                formData={(refResponse.overrides && refResponse.overrides.j_json) || {}}
                                classNames="sortableTreeClass"
                                onChange={(data) => {
                                    handleOnChange('overrides', {
                                        ...refResponse.overrides,
                                        j_json: { ...(refResponse.overrides && refResponse.overrides.j_json), ...data.formData }
                                    });
                                }}
                                onError={(err) => {
                                    console.log(`error  ${err}`);
                                }}
                                ErrorList={ErrorListTemplate}
                                fields={customFields}
                                transformErrors={customErrors}
                            />
                        </div>
                    </AccordionDetails>
                </Accordion>
            </Grid>
        );
    };

    return (
        <>
            <Grid container spacing={2}>
                <Grid item xs={12}>
                    <div className="MuiBox-root css-636293">
                        <h5 className="MuiTypography-root MuiTypography-h5 css-biawho-MuiTypography-root">
                            Reference
                            <Tooltip title="Open Reference in new tab">
                                <OpenInNewIcon
                                    style={{ marginLeft: 10 }}
                                    onClick={() =>
                                        window.open(
                                            `/${refResponse.client}/${refResponse.type}${
                                                refResponse.searchBy === 'filters' ? '' : `/${refResponse.id}`
                                            }`,
                                            '_blank'
                                        )
                                    }
                                />
                            </Tooltip>
                        </h5>
                        <hr className="MuiDivider-root MuiDivider-fullWidth css-1bs7d5u-MuiDivider-root" />
                    </div>
                    <h6
                        className="MuiTypography-root MuiTypography-subtitle2 css-y2mla6-MuiTypography-root"
                        style={{ margin: '10px auto', color: '#9e9e9e', fontSize: '0.75rem', fontWeight: 400 }}
                    >
                        Refer an instance of any config type here
                    </h6>
                </Grid>
                {isArrayChild && enableArrayOverride && getArrayIdComonponent()}
                {getOverridesDropDown()}

                <Grid item xs={2}>
                    <FormControl style={{ width: '100%' }}>
                        <InputLabel id="demo-simple-select-label">Select By</InputLabel>
                        <Select
                            id="box-selected-by"
                            label="Select By"
                            value={refResponse.searchBy || 'id'}
                            onChange={(ev) => {
                                handleOnChange('searchBy', ev.target.value);
                            }}
                        >
                            <MenuItem value="id">Id</MenuItem>
                            <MenuItem value="filters">Filters</MenuItem>
                        </Select>
                    </FormControl>
                </Grid>
                {refResponse.searchBy === 'filters' ? (
                    <>
                        <Grid item xs={4}>
                            <Autocomplete
                                disableClearable
                                id="combo-box-client"
                                options={clients}
                                getOptionLabel={(option) => option.title}
                                value={
                                    refResponse.client
                                        ? {
                                              id: refResponse.client,
                                              title: clientsMap[refResponse.client] || refResponse.client
                                          }
                                        : null
                                }
                                isOptionEqualToValue={(option, value) => option.id === value.id}
                                onChange={(ev, value) => {
                                    handleOnChange('client', value ? value.id : value);
                                }}
                                renderInput={(params) => <TextField {...params} label="Client" helperText="Referred Client's id" />}
                            />
                        </Grid>
                        <Grid item xs={5}>
                            <Autocomplete
                                disableClearable
                                id="combo-box-type"
                                options={types}
                                value={
                                    refResponse.type
                                        ? { id: refResponse.type, title: (typesMap && typesMap[refResponse.type]) || refResponse.type }
                                        : null
                                }
                                getOptionLabel={(option) => option.title}
                                isOptionEqualToValue={(option, value) => option.id === value.id}
                                onChange={(ev, value) => {
                                    handleOnChange('type', value ? value.id : value);
                                }}
                                renderInput={(params) => <TextField {...params} label="Type" helperText="Referred Config Type's id" />}
                            />
                        </Grid>
                        <Grid item xs={1}>
                            <Tooltip title="it will clear the reference">
                                <Button
                                    variant="text"
                                    style={{ marginTop: 5 }}
                                    onClick={() => {
                                        setRefResponse({});
                                        onChange({});
                                    }}
                                >
                                    Clear
                                </Button>
                            </Tooltip>
                        </Grid>
                        <Grid item xs={4} marginTop={3} marginBottom={3}>
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={refResponse.searchInSelf || false}
                                        onChange={(ev) => {
                                            handleOnChange('searchInSelf', ev.target.checked);
                                        }}
                                    />
                                }
                                label="Search directly in type (Bypass filters)"
                            />
                        </Grid>
                        <Grid item xs={refResponse.multipleResults ? 6 : 8} marginTop={3} marginBottom={3}>
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={refResponse.multipleResults || false}
                                        onChange={(ev) => {
                                            handleOnChange('multipleResults', ev.target.checked);
                                        }}
                                    />
                                }
                                label="Multiple Results (Overrides are not allowed with multiple results)"
                            />
                        </Grid>
                        {refResponse.multipleResults && (
                            <Grid item xs={2} marginTop={2}>
                                <TextField
                                    value={refResponse.multipleResultsLimit}
                                    label="Number of items"
                                    variant="outlined"
                                    type="number"
                                    onChange={(e) => {
                                        handleOnChange('multipleResultsLimit', e.target.value ? Number(e.target.value) : null);
                                    }}
                                />
                            </Grid>
                        )}
                        <Grid item xs={12}>
                            <FormLabel>Filters</FormLabel>
                            <Form
                                formContext={{ isOverride: true }}
                                schema={{ type: 'object', additionalProperties: true }}
                                uiSchema={UISchema}
                                validator={validator}
                                formData={refResponse.filters}
                                classNames="sortableTreeClass"
                                onChange={({ formData }) => {
                                    handleOnChange('filters', formData);
                                }}
                                onError={(err) => {
                                    console.log(`error  ${err}`);
                                }}
                                ErrorList={ErrorListTemplate}
                                fields={customFields}
                                transformErrors={customErrors}
                            />
                        </Grid>
                    </>
                ) : (
                    <>
                        <Grid item xs={3}>
                            <Autocomplete
                                disableClearable
                                id="combo-box-client"
                                options={clients}
                                getOptionLabel={(option) => option.title}
                                value={
                                    refResponse.client
                                        ? {
                                              id: refResponse.client,
                                              title: clientsMap[refResponse.client] || refResponse.client
                                          }
                                        : null
                                }
                                isOptionEqualToValue={(option, value) => option.id === value.id}
                                onChange={(ev, value) => {
                                    handleOnChange('client', value ? value.id : value);
                                }}
                                renderInput={(params) => <TextField {...params} label="Client" helperText="Referred Client's id" />}
                            />
                        </Grid>
                        <Grid item xs={3}>
                            <Autocomplete
                                disableClearable
                                id="combo-box-type"
                                options={types}
                                value={
                                    refResponse.type
                                        ? { id: refResponse.type, title: typesMap[refResponse.type] || refResponse.type }
                                        : null
                                }
                                getOptionLabel={(option) => option.title}
                                isOptionEqualToValue={(option, value) => option.id === value.id}
                                onChange={(ev, value) => {
                                    handleOnChange('type', value ? value.id : value);
                                }}
                                renderInput={(params) => <TextField {...params} label="Type" helperText="Referred Config Type's id" />}
                            />
                        </Grid>
                        <Grid item xs={3}>
                            <Autocomplete
                                disableClearable
                                id="combo-box-instances"
                                options={instanceList}
                                value={
                                    refResponse.id ? { id: refResponse.id, title: instanceIdsMap[refResponse.id] || refResponse.id } : null
                                }
                                getOptionLabel={(option) => option.title}
                                isOptionEqualToValue={(option, value) => option.id === value.id}
                                onChange={(ev, value) => {
                                    handleOnChange('id', value ? value.id : value);
                                }}
                                renderInput={(params) => <TextField {...params} label="Instance ID" helperText="Referred Instance's ID" />}
                            />
                        </Grid>
                        <Grid item xs={1}>
                            <Tooltip title="it will clear the reference">
                                <Button
                                    variant="text"
                                    style={{ marginTop: 5 }}
                                    onClick={() => {
                                        setRefResponse({});
                                        onChange({});
                                    }}
                                >
                                    Clear
                                </Button>
                            </Tooltip>
                        </Grid>
                    </>
                )}

                {renderReferenceOverrides()}
            </Grid>
        </>
    );
};

ReferenceInstance.propTypes = {
    formData: PropTypes.shape({}),
    onChange: PropTypes.func,
    formContext: PropTypes.shape({}),
    isArrayChild: PropTypes.bool,
    schema: PropTypes.shape({})
};

ReferenceInstance.defaultProps = {
    formData: {},
    onChange: () => {},
    formContext: {},
    isArrayChild: false,
    schema: {}
};

export default ReferenceInstance;
