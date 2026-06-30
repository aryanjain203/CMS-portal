import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import { SET_SELECTED_CLIENT } from 'store/actions';

import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import AceEditor from 'react-ace';
import 'ace-builds/src-noconflict/mode-json';
import 'ace-builds/src-noconflict/theme-terminal';
import 'ace-builds/webpack-resolver';

import _GET from 'lodash.get';
import _SET from 'lodash.set';
import CheckBox from 'ui-component/atoms/CheckBox';
import SubCard from 'ui-component/cards/SubCard';

import { Grid } from '@mui/material';
import { addNodeUnderParent } from '@nosferatu500/react-sortable-tree';

import { createTypeSchema, getTypeSchema, updateTypeSchema } from 'network/lib/type';
import { updateTypeInstance, getTypeInstanceByFilters } from 'network/lib/typeInstance';

// project imports
import { gridSpacing } from 'store/constant';
import { useSnackbar } from 'notistack';
import { systemProperties, DRAFTS } from 'utils/constants';
import { getClientDisplayName } from 'utils/common';

import './CreateType.scss';

import { getNodeKey } from '../../layout/MainLayout/Sidebar/MenuList/NavTree/helper';
import CustomForm from 'ui-component/atoms/CustomForm';
import RightSideBarComponent from 'ui-component/moledcule/rightSidebarToggler';
import SchemaBuilder from 'ui-component/moledcule/SchemaBuilder';

const intialTypeSchema = {
    j_json_schema: {
        type: 'object',
        properties: {}
    },
    j_meta: { displayName: '', description: '' },
    j_hasFilters: false,
    laterFilterEnabled: false // Add this line
};
const intialTypeFilterSchema = { j_json_schema: { type: 'object', properties: {} } };

// Meta fields shown up front; every other meta field is moved under "Advanced settings".
const PRIMARY_META_FIELDS = ['displayName', 'description'];

const UISchema = {
    isActive: {
        'ui:widget': 'hidden'
    },
    'ui:submitButtonOptions': {
        norender: true
    }
};

const CreateType = ({ edit }) => {
    const { enqueueSnackbar } = useSnackbar();
    const { client: CLIENT, type, id } = useParams();
    const navigate = useNavigate();
    const { newTypeNode } = useSelector((state) => state.customization);
    const userData = useSelector((state) => state.user);

    const [isFilterRequired, setIsFilterRequired] = useState(false);
    const [isTypeReferenceContainer, setIsTypeReferenceContainer] = useState(false);
    const [typeSchema, setTypeSchema] = useState(intialTypeSchema);
    const [typeFilterSchema, setTypeFilterSchema] = useState(intialTypeFilterSchema);
    const [jrefSchema, setJrefSchema] = useState({});
    const [jmetaSchema, setJmetaSchema] = useState({});
    const [closeSideBar, setCloseSideBar] = useState(false);
    const [typeInstanceVersionList, setTypeInstanceVersionList] = useState([]);
    const [prevHasFilters, setPrevHasFilters] = useState(false); // Add this state
    // How the type schema is authored: 'ui' (visual SchemaBuilder, default) or 'json' (Ace editor).
    const [typeSchemaView, setTypeSchemaView] = useState('ui');

    const dispatch = useDispatch();

    const getTypeInstanceVersionList = useCallback(
        (instanceView, currentInstance) => {
            getTypeInstanceByFilters(CLIENT, `types_versions`, { j_parentId: id, search_in_self: true, db_env: instanceView }).then(
                ({ data = [], status }) => {
                    if (status === 200) {
                        setTypeInstanceVersionList([currentInstance, ...data.reverse()]);
                    }
                }
            );
        },
        [CLIENT, id, type]
    );

    const getTypeAndFilterSchema = async () => {
        const { data: typeSchemaData } = await getTypeSchema(CLIENT, type);

        if (typeSchemaData) {
            const {
                j_meta: { isReferenceContainer = false }
            } = typeSchemaData;
            setTypeSchema({
                ...typeSchemaData,
                laterFilterEnabled: typeSchemaData.laterFilterEnabled
            });
            setPrevHasFilters(typeSchemaData.j_hasFilters); // Store the initial hasFilters value
            setIsFilterRequired(typeSchemaData.j_hasFilters);
            setIsTypeReferenceContainer(isReferenceContainer);
            getTypeInstanceVersionList(DRAFTS, typeSchemaData);

            if (typeSchemaData?.j_hasFilters) {
                const { data: typeFilterSchemaData } = await getTypeSchema(CLIENT, `${type}_filters`);
                setTypeFilterSchema(typeFilterSchemaData);
            }
        }
    };

    const getJrefSchema = useCallback(async () => {
        const { data: typeSchemaData } = await getTypeSchema('core', 'j_ref');
        if (typeSchemaData) {
            setTypeSchema({ ...typeSchema, j_json_schema: typeSchemaData.j_json_schema });
        }
        return typeSchemaData;
    }, []);

    const getJmetaSchema = () => {
        getTypeSchema('core', 'j_meta')
            .then(({ data: { j_json_schema: schema } = {} }) => setJmetaSchema(schema))
            .catch((e) => e);
    };

    useEffect(() => {
        if (edit) {
            getTypeAndFilterSchema();
        } else {
            setTypeSchema(intialTypeSchema);
            setIsFilterRequired(false);
            setTypeFilterSchema(intialTypeFilterSchema);
        }
    }, [edit]);

    useEffect(() => {
        getJmetaSchema();
        if (!jrefSchema.j_json_schema && isTypeReferenceContainer && !edit) {
            getJrefSchema();
        }
    }, [edit, isTypeReferenceContainer, jrefSchema]);

    const handleCheckBoxChange = (isSelected) => {
        setIsFilterRequired(isSelected);
    };

    const addNodeUnderParentRes = (navTreeData, path = '', typeName, id) => {
        const node = addNodeUnderParent({
            treeData: navTreeData,
            parentKey: path[path.length - 1],
            expandParent: true,
            getNodeKey,
            newNode: {
                title: typeName,
                isType: true,
                id
            },
            addAsFirstChild: false
        });

        return node.treeData;
    };

    const updateTreeData = async (data, client) => {
        const clientData = _GET(userData, `clients.${client}.details`);
        const updatedClientData = {
            ...clientData,
            [systemProperties.J_JSON]: { navigation: { ...clientData[systemProperties.J_JSON].navigation, children: data } }
        };

        const payload = {
            [systemProperties.J_META]: updatedClientData.j_meta,
            [systemProperties.J_JSON]: updatedClientData.j_json,
            j_id: updatedClientData.j_id
        };

        const draftDBData = await updateTypeInstance('core', 'clients', clientData.id, payload);
        const publishDBData = await updateTypeInstance('core', 'clients', clientData.id, payload, 'published');
        if (draftDBData && publishDBData && draftDBData.data && publishDBData.data) {
            dispatch({ type: SET_SELECTED_CLIENT, payload: _SET(userData.clients, `${client}.details`, publishDBData.data) });
        }
    };

    const addMaxMinForRangeFilter = (schema) => {
        const { properties = {}, required = [] } = schema;

        const keys = Object.keys(properties);
        keys.forEach((key) => {
            const { j_filter_type: filterType = '', title } = properties[key];
            const maxKeyName = `j_max_${key}`;
            const minKeyName = `j_min_${key}`;
            if (filterType === 'range') {
                properties[minKeyName] = {
                    type: 'number',
                    title: `minimum ${title || key} value`
                };
                properties[maxKeyName] = {
                    type: 'number',
                    title: `maximum ${title || key} value`
                };
                required.push(maxKeyName, minKeyName);
                schema.required = required;
            }
        });
    };

    const createTypeFilterSchema = (typeName) => {
        if (edit) {
            const typeJID = typeFilterSchema.j_id || `${typeName}_filters`.toLowerCase().replaceAll(' ', '_');

            const upsertSchema = typeFilterSchema.id ? updateTypeSchema : createTypeSchema;
            addMaxMinForRangeFilter(typeFilterSchema.j_json_schema);
            upsertSchema(CLIENT, typeJID, typeFilterSchema, typeFilterSchema.id)
                .then((res) => {
                    if (res?.data) {
                        enqueueSnackbar('Type Filter updated successfully', {
                            variant: 'success'
                        });
                    }
                })
                .catch((err) => {
                    const { response: { data: { message } = {} } = {} } = err;
                    enqueueSnackbar(`Type Filter updation Error:   ${message}`, {
                        variant: 'error'
                    });
                });
        } else {
            const {
                j_meta: { displayName: TYPE_NAME }
            } = typeSchema;
            const typeMetaData = {
                displayName: `${TYPE_NAME} filters`,
                description: `schema for ${TYPE_NAME} filters`
            };
            addMaxMinForRangeFilter(typeFilterSchema.j_json_schema);

            createTypeSchema(CLIENT, `${typeName}_filters`, { ...typeFilterSchema, [systemProperties.J_META]: typeMetaData })
                .then((res) => {
                    if (res?.data) {
                        enqueueSnackbar('Type Filter created successfully', {
                            variant: 'success'
                        });
                    }
                })
                .catch((err) => {
                    const { response: { data: { message } = {} } = {} } = err;
                    enqueueSnackbar(`Type Filter creation Error:   ${message}`, {
                        variant: 'error'
                    });
                });
        }
    };

    // eslint-disable-next-line consistent-return
    const upsertTypes = () => {
        const {
            j_meta: { displayName, description }
        } = typeSchema;

        const jsonSchema = typeSchema.j_json_schema.properties || typeSchema.j_json_schema.j_type_ref || typeSchema.j_json_schema.items;

        if (!displayName) return enqueueSnackbar('Type name is required.', { variant: 'error' });
        if (!description) return enqueueSnackbar('Type description is required.', { variant: 'error' });
        if (Object.keys(jsonSchema).length === 0) return enqueueSnackbar('Type schema is required', { variant: 'error' });
        if (isFilterRequired && Object.keys(typeFilterSchema.j_json_schema).length === 0) {
            return enqueueSnackbar('Type filter schema is required', { variant: 'error' });
        }

        let updatedTypeSchema = { ...typeSchema };
        const { clients } = userData;
        const {
            details: {
                j_json: { navigation }
            }
        } = clients[CLIENT];

        if (displayName) {
            updatedTypeSchema = {
                ...typeSchema,
                [systemProperties.HASFILTERS]: isFilterRequired,
                j_meta: { ...typeSchema.j_meta, isReferenceContainer: isTypeReferenceContainer }
            };

            const upsertTypeSchemaFn = edit ? updateTypeSchema : createTypeSchema;
            const typeJID = typeSchema.j_id || displayName.toLowerCase().replaceAll(' ', '_');
            if (edit) {
                if (!prevHasFilters && isFilterRequired) {
                    // Filters were enabled after instances were created
                    updatedTypeSchema.laterFilterEnabled = true;
                } else if (!isFilterRequired) {
                    // Filters were disabled
                    updatedTypeSchema.laterFilterEnabled = false;
                }
            }
            upsertTypeSchemaFn(CLIENT, typeJID, updatedTypeSchema, id)
                .then((res) => {
                    if (res?.data) {
                        const { j_id: jID } = res.data;
                        if (isFilterRequired) {
                            createTypeFilterSchema(typeJID);
                        }
                        if (!edit) {
                            const node = addNodeUnderParentRes(navigation.children, newTypeNode.path, displayName, jID || typeJID);
                            updateTreeData(node, CLIENT);
                        }
                        enqueueSnackbar(edit ? 'Type updated successfully' : 'Type created successfully', {
                            variant: 'success'
                        });
                        navigate(`/${CLIENT}/${jID}`);
                    }
                })
                .catch((err) => {
                    const { response: { data: { message } = {} } = {} } = err;
                    enqueueSnackbar(`Type creation Error:   ${message}`, {
                        variant: 'error'
                    });
                });
        }
    };

    const handleContainerRefToggle = () => {
        setIsTypeReferenceContainer((value) => {
            if (value) {
                setTypeSchema(intialTypeSchema);
            }
            return !value;
        });
    };

    const handleVersionDropdownChange = ({ target: { value: id } = {} }) => {
        const instanceData = typeInstanceVersionList.find((version) => version.id === id);
        setTypeSchema(instanceData);
        setCloseSideBar(true);
    };

    const onChangeTypeSchema = (ev, editor) => {
        if (editor.getSession().getAnnotations().length === 0) {
            setTypeSchema({ ...typeSchema, j_json_schema: JSON.parse(editor.getValue()) });
        }
    };

    // Schema produced by the visual builder (alternate to the JSON editor).
    const onChangeTypeSchemaUI = (builtSchema) => {
        setTypeSchema((prev) => ({ ...prev, j_json_schema: builtSchema }));
    };

    // Reference-container types use a fixed (read-only) j_ref schema, so the visual builder
    // isn't applicable there — force the JSON view in that case.
    const effectiveSchemaView = isTypeReferenceContainer ? 'json' : typeSchemaView;

    // Clients and their types, so the visual builder can offer "Existing Schema" references.
    const referenceClients = useMemo(() => {
        const clients = userData.clients || {};
        const flattenTypes = (nodes = []) =>
            nodes.reduce((acc, node) => {
                if (node.isDirectory) return acc.concat(flattenTypes(node.children));
                if (node.id) acc.push({ id: node.id, title: node.title });
                return acc;
            }, []);

        return Object.keys(clients).map((key) => ({
            value: key,
            label: getClientDisplayName(key, clients),
            types: flattenTypes(clients[key]?.details?.j_json?.navigation?.children || [])
        }));
    }, [userData.clients]);

    // Split the type's meta form so only Display Name & Description show up front; the rest
    // of the meta fields go under "Advanced settings".
    const metaSchema = jmetaSchema.properties && jmetaSchema.properties.j_meta;
    const buildMetaSubSchema = (mSchema, keepPrimary) => {
        if (!mSchema || !mSchema.properties) return null;
        const properties = {};
        Object.keys(mSchema.properties).forEach((fieldKey) => {
            const isPrimary = PRIMARY_META_FIELDS.includes(fieldKey);
            if (isPrimary === keepPrimary) properties[fieldKey] = mSchema.properties[fieldKey];
        });
        if (Object.keys(properties).length === 0) return null;
        const required = (mSchema.required || []).filter((fieldKey) => properties[fieldKey]);
        const subSchema = { ...mSchema, properties, required };
        // The full j_meta is passed to both halves; allow the fields living in the other half
        // to pass through without "additional property" validation errors.
        delete subSchema.additionalProperties;
        return subSchema;
    };
    const primaryMetaSchema = buildMetaSubSchema(metaSchema, true);
    const advancedMetaSchema = buildMetaSubSchema(metaSchema, false);

    const updateMeta = ({ formData }) => setTypeSchema((prev) => ({ ...prev, j_meta: { ...prev.j_meta, ...formData } }));

    const onChangeTypeFilterSchema = (ev, editor) => {
        if (editor.getSession().getAnnotations().length === 0) {
            setTypeFilterSchema({ ...typeFilterSchema, j_json_schema: JSON.parse(editor.getValue()) });
        }
    };

    const getVersionListDropdown = () => {
        const menuItems = typeInstanceVersionList.map((version, i) => {
            if (version) {
                const { j_updatedAt: updatedAt, j_updatedBy: updatedBy, id } = version;
                const itemTitle = `${updatedBy}:${new Date(updatedAt).toLocaleDateString()}:${new Date(updatedAt).toLocaleTimeString()}`;
                return (
                    <MenuItem key={id} value={id}>
                        {i === 0 ? `latest(${itemTitle})` : itemTitle}
                    </MenuItem>
                );
            }
            return version;
        });

        return (
            <Grid item xs={12}>
                <SubCard>
                    <FormControl fullWidth>
                        <InputLabel id="demo-simple-select-label">Versions</InputLabel>
                        <Select
                            labelId="demo-simple-select-label"
                            id="demo-simple-select"
                            value={typeSchema.id}
                            label="Select Version"
                            onChange={handleVersionDropdownChange}
                        >
                            {menuItems}
                        </Select>
                    </FormControl>
                </SubCard>
            </Grid>
        );
    };

    const renderSidebar = () => (
        <RightSideBarComponent closeSideBar={closeSideBar} setCloseSideBar={setCloseSideBar} isDiffchecker={false}>
            {typeInstanceVersionList.length > 0 && getVersionListDropdown()}
        </RightSideBarComponent>
    );

    return (
        <>
            {renderSidebar()}
            <Grid container spacing={gridSpacing}>
                <Grid item xs={12}>
                    {!edit && (
                        <div className="heading_text">
                            Create new configuration type for <b>{CLIENT.toUpperCase()}</b> client
                        </div>
                    )}
                    {edit && (
                        <div className="heading_text">
                            Edit configuration type <b>{typeSchema.j_meta.displayName}</b> for <b>{CLIENT.toUpperCase()}</b> client
                        </div>
                    )}

                    <CustomForm
                        uiSchema={UISchema}
                        schema={primaryMetaSchema}
                        formData={typeSchema && typeSchema.j_meta}
                        onChange={updateMeta}
                    />

                    {advancedMetaSchema && (
                        <Accordion
                            disableGutters
                            className="advanced_settings"
                            sx={{ mt: 1, boxShadow: 'none', border: '1px solid #0000001F' }}
                        >
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <span className="advanced_settings_title">Advanced settings</span>
                            </AccordionSummary>
                            <AccordionDetails>
                                <CustomForm
                                    uiSchema={UISchema}
                                    schema={advancedMetaSchema}
                                    formData={typeSchema && typeSchema.j_meta}
                                    onChange={updateMeta}
                                />
                            </AccordionDetails>
                        </Accordion>
                    )}
                </Grid>
                <Grid item xs={12}>
                    <div className="d_flex">
                        <div className="mb_20">
                            <CheckBox
                                isChecked={isFilterRequired}
                                label=" Enable Filters for this config Type"
                                OnChange={handleCheckBoxChange}
                            />
                        </div>
                        <div style={edit ? { pointerEvents: 'none', opacity: 0.4 } : {}} className="mb_20">
                            <CheckBox
                                isChecked={isTypeReferenceContainer}
                                label=" is container ref type"
                                OnChange={handleContainerRefToggle}
                            />
                        </div>
                    </div>

                    <Grid container spacing={2}>
                        <Grid item xs={isFilterRequired ? 7 : 11}>
                            <div className="schema_view_header">
                                <labels>Type Schema</labels>
                                <ToggleButtonGroup
                                    size="small"
                                    exclusive
                                    value={effectiveSchemaView}
                                    onChange={(ev, view) => view && setTypeSchemaView(view)}
                                    className="schema_view_toggle"
                                >
                                    <ToggleButton value="ui" disabled={isTypeReferenceContainer}>
                                        Visual
                                    </ToggleButton>
                                    <ToggleButton value="json">JSON</ToggleButton>
                                </ToggleButtonGroup>
                            </div>
                            {effectiveSchemaView === 'ui' ? (
                                <SchemaBuilder
                                    key={`type-schema-builder-${typeSchema.id || 'new'}`}
                                    title="Type Schema"
                                    schema={typeSchema.j_json_schema}
                                    referenceClients={referenceClients}
                                    onSchemaChange={onChangeTypeSchemaUI}
                                />
                            ) : (
                                <AceEditor
                                    placeholder="Type Schema"
                                    mode="json"
                                    theme="terminal"
                                    name="typeSchema"
                                    width={isFilterRequired ? '900' : '100%'}
                                    readOnly={isTypeReferenceContainer}
                                    value={JSON.stringify(typeSchema.j_json_schema, null, '\t')}
                                    onBlur={onChangeTypeSchema}
                                />
                            )}
                        </Grid>

                        {isFilterRequired && (
                            <Grid item xs={5}>
                                <labels>Filter Schema</labels>
                                <AceEditor
                                    placeholder="Type Filter Schema"
                                    mode="json"
                                    theme="terminal"
                                    name="typeFilterSchema"
                                    width="300"
                                    value={JSON.stringify(typeFilterSchema.j_json_schema, null, '\t')}
                                    onBlur={onChangeTypeFilterSchema}
                                />
                            </Grid>
                        )}
                    </Grid>

                    {/* JSON editor for type's filters schema */}
                    <div className="footerBottom">
                        <div className="button_container">
                            <button type="submit" className="btn button1" onClick={upsertTypes}>
                                {edit ? 'Update' : 'Save'}
                            </button>
                        </div>
                    </div>
                </Grid>
            </Grid>
        </>
    );
};

export default CreateType;
