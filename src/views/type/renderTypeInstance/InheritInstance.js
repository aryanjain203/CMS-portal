/* eslint-disable camelcase */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
// material-ui
import SubCard from 'ui-component/cards/SubCard';
import { Grid, Divider, FormControlLabel, Switch } from '@mui/material';
import Alert from '@mui/material/Alert';
import CustomForm from 'ui-component/atoms/CustomForm';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useSnackbar } from 'notistack';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

// project imports
import { gridSpacing } from 'store/constant';
import { systemProperties, JARVIS_SERVER_URL, DRAFTS, PUBLISHED, snackbarOptions } from 'utils/constants';
import {
    getTypeInstanceById,
    updateTypeInstance,
    createTypeInstance,
    publishTypeInstance,
    getTypeInstanceByFilters
} from 'network/lib/typeInstance';
import './RenderTypeInstance.scss';
import RightSideBarComponent from 'ui-component/moledcule/rightSidebarToggler';
import InstanceViewButtons from './InstanceViewButton';
import { getTypeSchema } from 'network/lib/type';
import JsonEditorForm from './JsonEditorForm';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import TextField from '@mui/material/TextField';
import mongoDBObjectIDGenerator from 'utils/mongodb-objectid-generator';
import { RightSidebarContext, RootInstanceContext } from 'ui-component/atoms/context';
import { getInstanceMetaUiSchema, uiFilterSchema, instanceBobyUiSchema } from './instanceUiSchemas';
import isEqual from 'lodash.isequal';
import {
    formatTypeInstanceVersionLabel,
    pickRelevantData,
    pickFilterData,
    handlingForFailedPromises,
    getFilterInstanceHash
} from 'utils/common';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import TypeInstanceVersionDropdown from './TypeInstanceVersionDropdown';

const InheritInstance = (props) => {
    let savedInstanceId = '';
    const navigate = useNavigate();
    const params = useParams();
    const { client, type, id } = params;
    const instId = id;
    const { enqueueSnackbar } = useSnackbar();
    const {
        creationChoice,
        typeInstance = {},
        typeSchema = {},
        filterInstance = {},
        publishedFilterInstance = null,
        filterSchema = {},
        hasDraftInstance: isDraftInstance,
        hasPublishedInstance: publishedInstance,
        onFormChange,
        resetUnsavedForm
    } = props;

    const [instanceView, setInstanceView] = useState(DRAFTS);
    const [hasDraftInstance, setHasDraftInstance] = useState(null);
    const [typeInstanceData, setTypeInstanceData] = useState(() => {
        if (creationChoice && typeInstance?.j_json?.j_ref) {
            return {
                ...typeInstance,
                j_json: {
                    ...typeInstance.j_json,
                    j_ref: { ...typeInstance.j_json.j_ref, overrides: {} }
                }
            };
        }
        return typeInstance;
    });
    const [lastSavedDraftData, setLastSavedDraftData] = useState(typeInstance);
    const [lastSavedPublishedData, setLastSavedPublishedData] = useState(null);
    const [lastSavedDraftFilterData, setLastSavedDraftFilterData] = useState(filterInstance);
    const [lastSavedPublishedFilterData, setLastSavedPublishedFilterData] = useState(publishedFilterInstance);
    const [hasPublishedInstance, setHasPublishedInstance] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [typeInstanceVersionList, setTypeInstanceVersionList] = useState([]);
    const [draftVersionList, setDraftVersionList] = useState([]);
    const [publishedVersionList, setPublishedVersionList] = useState([]);
    const [selectedVersionIndex, setSelectedVersionIndex] = useState(0);
    const [typeInstanceFiltersData, setTypeInstanceFiltersData] = useState(filterInstance);
    const [isFormEditable, setIsFormEditable] = useState(true);
    const [closeSideBar, setCloseSideBar] = useState(false);
    const [closeFilterSideBar, setCloseFilterSideBar] = useState(true);
    const [closeSettingSideBar, setCloseSettingSideBar] = useState(false);
    const [jrefSchema, setJrefSchema] = useState({});
    const [jmetaSchema, setJmetaSchema] = useState({});
    const [startDate, setStartDate] = useState('');
    const [endtDate, setEndDate] = useState('');
    const [isActive, setIsActive] = useState(!!creationChoice);
    const [filterFormData, setFilterFormData] = useState({ formData: {}, schema: { properties: {} } });

    const [typeInstanceSchema, setTypeInstanceSchema] = useState({ j_meta: { displayName: type.replaceAll('_', ' ') } });

    const [useJsonEditor, setUseJsonEditor] = useState(false);
    const userData = useSelector((state) => state.user);
    const { role = '' } = userData;
    const disableSubmitButton = !creationChoice && typeSchema.hasFilters && !typeInstanceFiltersData.id;
    const [parentInstance, setParentInstance] = useState({});

    useEffect(() => {
        const { j_json: rootData = {} } = typeInstance;
        const { j_ref: { id: parentId } = {} } = rootData;
        const id = creationChoice ? typeInstance.id : parentId;
        getTypeInstanceById(client, type, id, { resolve_refs: true }).then((res) => {
            const { status, data: { j_json = {} } = {} } = res;
            if (status === 200) {
                const parentInstanceData = j_json;
                setParentInstance(parentInstanceData);
            }
        });
    }, [client, creationChoice, type, typeInstance]);

    useEffect(() => {
        if (typeInstanceData && typeInstanceData.j_meta && typeInstanceData.j_meta.active_start_time) {
            setStartDate(typeInstanceData.j_meta.active_start_time);
        } else {
            setStartDate('');
        }

        if (typeInstanceData && typeInstanceData.j_meta && typeInstanceData.j_meta.active_end_time) {
            setEndDate(typeInstanceData.j_meta.active_end_time);
        } else {
            setEndDate('');
        }

        if (typeInstanceData && typeInstanceData.j_meta && typeInstanceData.j_meta.isActive) {
            setIsActive(typeInstanceData.j_meta.isActive);
        }
    }, [typeInstanceData, typeInstanceData.j_meta]);

    const instanceMetaUiSchema = useMemo(() => getInstanceMetaUiSchema(role, jmetaSchema), [role, jmetaSchema]);
    const isFormDirty = useMemo(() => {
        const mainDirty = !isEqual(pickRelevantData(typeInstanceData), pickRelevantData(lastSavedDraftData));
        const filterDirty =
            typeSchema.j_hasFilters && !isEqual(pickFilterData(typeInstanceFiltersData), pickFilterData(lastSavedDraftFilterData));
        return mainDirty || filterDirty;
    }, [typeInstanceData, lastSavedDraftData, typeInstanceFiltersData, lastSavedDraftFilterData, typeSchema.j_hasFilters]);
    // const { isDraftNeedsToBePublished } = useMemo(() => {
    //     const mainDirty = !isEqual(pickRelevantData(lastSavedPublishedData), pickRelevantData(lastSavedDraftData));
    //     const filterDirty =
    //         typeSchema.j_hasFilters && !isEqual(pickFilterData(lastSavedDraftFilterData), pickFilterData(lastSavedPublishedFilterData));
    //     return {
    //         isDraftNeedsToBePublished: mainDirty || filterDirty,
    //         isMainDirtyForPublish: mainDirty,
    //         isFilterDirtyForPublish: filterDirty
    //     };
    // }, [lastSavedPublishedData, lastSavedDraftData, lastSavedDraftFilterData, lastSavedPublishedFilterData, typeSchema.j_hasFilters]);
    const disableSaveAsDraftButton = !isFormDirty || isSaving;
    const disablePublishButton = disableSubmitButton || isFormDirty || isSaving || isPublishing;

    const getJrefSchema = () => {
        getTypeSchema('core', 'j_ref')
            .then(({ data: { j_json_schema: schema } = {} }) => setJrefSchema(schema))
            .catch((e) => e);
    };

    const getJmetaSchema = () => {
        getTypeSchema('core', 'j_meta')
            .then(({ data: { j_json_schema: { properties } } = {} }) => setJmetaSchema(properties.j_meta))
            .catch((e) => e);
    };

    const getTypeInstanceSchema = () => {
        getTypeSchema(client, type)
            .then(({ data }) => {
                setTypeInstanceSchema(data);
            })
            .catch((e) => e);
    };

    // eslint-disable-next-line consistent-return
    const upsertInstanceDetails = async (api, finalBody) => {
        try {
            return await api(client, type, id, finalBody);
        } catch (err) {
            const { response: { data = {} } = {} } = err || {};
            enqueueSnackbar(`Error in Submiting Instance Data:  ${data.message}`, {
                variant: 'error',
                ...snackbarOptions
            });
        }
    };

    // eslint-disable-next-line consistent-return
    const upsertFilterInstanceDetails = async (api, id, finalBody) => {
        const keysToIgnore = ['j_createdAt', 'updatedAt', 'createdAt', 'id', 'j_version', 'j_updatedBy', 'j_createdBy'];
        Object.keys(finalBody).forEach((key) => {
            if (keysToIgnore.includes(key)) {
                delete finalBody[key];
            }
        });
        try {
            return await api(client, `${type}_filters`, id, finalBody);
        } catch (err) {
            const { response: { data = {} } = {} } = err || {};
            enqueueSnackbar(`Error in Submiting Filter Instance Data:  ${data.message}`, {
                variant: 'error',
                ...snackbarOptions
            });
        }
    };

    const getTypeInstanceVersionList = useCallback(
        (instanceView) => {
            const draftVersionListCall = getTypeInstanceByFilters(client, `${type}_versions`, {
                j_parentId: id,
                search_in_self: true,
                db_env: DRAFTS
            });
            const publishedVersionListCall = getTypeInstanceByFilters(client, `${type}_versions`, {
                j_parentId: id,
                search_in_self: true,
                db_env: PUBLISHED
            });
            const publishedInstanceCall = getTypeInstanceById(client, type, id, { db_env: PUBLISHED });
            const draftInstanceCall = getTypeInstanceById(client, type, id, { db_env: DRAFTS });

            Promise.all(
                handlingForFailedPromises([draftInstanceCall, publishedInstanceCall, draftVersionListCall, publishedVersionListCall])
            ).then(([draftInstanceResponse, publishedInstanceResponse, draftsVersionListResponse, publishedVersionListResponse]) => {
                const publishedVersionList = [];
                const draftVersionList = [];
                if (publishedInstanceResponse && publishedInstanceResponse.status === 200) {
                    const { data: publishedInstanceData = {} } = publishedInstanceResponse;
                    publishedVersionList.push(publishedInstanceData);
                    setLastSavedPublishedData(publishedInstanceData);
                    if (publishedInstanceResponse && publishedInstanceResponse.status === 200) {
                        const { data: publishedVersionListData = [] } = publishedVersionListResponse;
                        publishedVersionList.push(...publishedVersionListData.reverse());
                    }
                }
                if (draftInstanceResponse && draftInstanceResponse.status === 200) {
                    const { data: draftInstanceData = {} } = draftInstanceResponse;
                    draftVersionList.push(draftInstanceData);
                    if (draftsVersionListResponse && draftsVersionListResponse.status === 200) {
                        const { data: draftVersionListData = [] } = draftsVersionListResponse;
                        draftVersionList.push(...draftVersionListData.reverse());
                    }
                }
                setTypeInstanceVersionList(instanceView === DRAFTS ? draftVersionList : publishedVersionList);
                setDraftVersionList(draftVersionList);
                setPublishedVersionList(publishedVersionList);
                setSelectedVersionIndex(0);
            });

            // getTypeInstanceByFilters(client, `${type}_versions`, { j_parentId: id, search_in_self: true, db_env: instanceView }).then(
            //     ({ data = [], status }) => {
            //         if (status === 200) {
            //             setTypeInstanceVersionList([currentInstance, ...data.reverse()]);
            //         }
            //     }
            // );
        },
        [client, id, type]
    );

    useEffect(() => {
        getJrefSchema();
        getJmetaSchema();
        getTypeInstanceSchema();
    }, []);

    useEffect(() => {
        if (!creationChoice) {
            setTypeInstanceData(typeInstance);
            setLastSavedDraftData(typeInstance);
            setTypeInstanceFiltersData(filterInstance);
            setLastSavedDraftFilterData(filterInstance);
            setLastSavedPublishedFilterData(publishedFilterInstance);
            setHasDraftInstance(isDraftInstance);
            setHasPublishedInstance(!!publishedInstance);
            getTypeInstanceVersionList(DRAFTS, typeInstance);
        }

        if (filterInstance && filterSchema) {
            setFilterFormData({
                ...filterFormData,
                formData: filterInstance,
                schema: filterSchema
            });
        }
    }, [
        creationChoice,
        typeInstance,
        filterInstance,
        publishedFilterInstance,
        isDraftInstance,
        publishedInstance,
        filterSchema,
        getTypeInstanceVersionList
    ]);

    const feedBaseURL = `${JARVIS_SERVER_URL}/v1/feeds/${client}/${type}`;
    const { j_hasFilters: hasFilters = false } = typeSchema;

    const navigateToInstance = (id) => {
        navigate(`/${client}/${type}/${id}`);
    };

    const publishInstance = () => {
        setIsPublishing(true);
        publishTypeInstance(client, type, id)
            .then((res) => {
                const { status, data } = res;
                if (status === 200) {
                    // Check PublishWebhook status
                    const publishWebhook = data?.PublishWebhook;
                    if (publishWebhook?.status === 'success') {
                        enqueueSnackbar('Instance published successfully and data sent to post submit webhook endpoint', {
                            variant: 'success',
                            ...snackbarOptions
                        });
                    } else if (publishWebhook?.status === 'error') {
                        const errorMessage = publishWebhook?.message || '';
                        enqueueSnackbar(`Instance published but Error sending data to post submit webhook endpoint: ${errorMessage}`, {
                            variant: 'error',
                            ...snackbarOptions
                        });
                    } else {
                        // Fallback for cases where PublishWebhook might not be present
                        enqueueSnackbar('Instance published successfully', {
                            variant: 'success',
                            ...snackbarOptions
                        });
                    }

                    // Handle filters separately (not related to PublishWebhook)
                    const { id: filterId } = typeInstanceFiltersData || {};
                    if (hasFilters) {
                        publishTypeInstance(client, `${type}_filters`, filterId)
                            .then((filterRes) => {
                                if (filterRes.status === 200) {
                                    enqueueSnackbar('Filter instance published successfully', {
                                        variant: 'success',
                                        ...snackbarOptions
                                    });
                                }
                                setHasDraftInstance(false);
                                setHasPublishedInstance(true);
                                setLastSavedPublishedData(lastSavedDraftData);
                                setLastSavedPublishedFilterData(lastSavedDraftFilterData);
                            })
                            .catch(() => {
                                enqueueSnackbar('Error in publishing filter instance', {
                                    variant: 'error',
                                    ...snackbarOptions
                                });
                            });
                    } else {
                        setHasDraftInstance(false);
                        setHasPublishedInstance(true);
                        setLastSavedPublishedData(lastSavedDraftData);
                    }
                }
            })
            .catch(() => {
                enqueueSnackbar('Error in publishing instance', {
                    variant: 'error',
                    ...snackbarOptions
                });
            })
            .finally(() => {
                setIsPublishing(false);
            });
    };

    const createFormDataFromSelectedInstance = () => {
        const {
            j_json: {
                j_overrides,
                j_ref: { id: instanceId, overrides, client: instanceClient, type: instanceType, itemName, j_merge_strategy } = {}
            } = {},
            j_meta: meta
        } = typeInstanceData;
        const data = {
            j_meta: creationChoice ? typeInstanceData.j_meta : meta,
            j_ref: {
                id: creationChoice ? typeInstance.id : instanceId,
                client: instanceClient || client,
                type: instanceType || type,
                overrides,
                itemName,
                j_merge_strategy
            },
            j_overrides
        };
        return data;
    };

    const onTypeInstaceFilterDataSubmit = async () => {
        try {
            const { formData, schema } = filterFormData;
            const properties =
                schema?.j_json_schema?.properties && Object.keys(schema.j_json_schema.properties).length > 0
                    ? schema.j_json_schema.properties
                    : schema?.properties || {};
            formData.j_filterInstanceHash = getFilterInstanceHash(Object.keys(properties), formData);
            const finalFilterData = {};
            Object.keys(formData).forEach((key) => {
                finalFilterData[key] = formData[key];
            });

            const { id } = typeInstanceFiltersData || {};
            let filterCheck;
            try {
                filterCheck = await getTypeInstanceByFilters(client, `${type}_filters`, {
                    j_filterInstanceHash: formData.j_filterInstanceHash,
                    onlyone: true,
                    exact_match: true
                });
            } catch (err) {
                // If error is 404, treat as "not found" and continue
                if (err?.response?.status === 404) {
                    filterCheck = { status: 404 };
                } else {
                    // For other errors, show error and return
                    enqueueSnackbar('Unexpected error during filter check', { variant: 'error', ...snackbarOptions });
                    console.error('filterCheck', err);
                    return;
                }
            }

            if (filterCheck?.status === 200 && (creationChoice || filterCheck.data?.instance !== params.id)) {
                const instanceId = filterCheck.data.instance;
                const instanceUrl = `/${client}/${type}/${instanceId}`;

                enqueueSnackbar(
                    <span>
                        Filter instance already exists.{' '}
                        <a
                            href={instanceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#4FC3F7', textDecoration: 'underline', fontWeight: 'bold' }}
                        >
                            Link to Duplicate Filter Instance
                        </a>
                    </span>,
                    { variant: 'error', ...snackbarOptions }
                );

                return;
            }

            const api = creationChoice ? createTypeInstance : updateTypeInstance;

            const instanceApiBody = filterFormData.instanceApiBody;

            const instanceResponse = await upsertInstanceDetails(api, instanceApiBody);
            let finalBody;
            if (instanceResponse.status === 200 && instanceResponse.data && instanceResponse.data.id) {
                finalBody = { ...finalFilterData, [systemProperties.INSTANCEID]: instanceResponse.data.id };
            }

            const apiId = !id ? mongoDBObjectIDGenerator() : id;
            const filterApi = !id ? createTypeInstance : updateTypeInstance;

            const filterInstanceResponse = await upsertFilterInstanceDetails(filterApi, apiId, finalBody);
            if (!filterInstanceResponse || filterInstanceResponse.status !== 200) {
                enqueueSnackbar('Error creating/updating filter instance', {
                    variant: 'error',
                    ...snackbarOptions
                });
                return;
            }
            const { data: instanceDetails } = instanceResponse;
            const { data: filterInstanceDetails } = filterInstanceResponse;
            const publishWebhook = instanceDetails?.PublishWebhook;
            if (publishWebhook?.status === 'success') {
                enqueueSnackbar('Instance and Filter Data Submited Successfully and data sent to post submit webhook endpoint', {
                    variant: 'success',
                    ...snackbarOptions
                });
            } else if (publishWebhook?.status === 'error') {
                const errorMessage = publishWebhook?.message || '';
                enqueueSnackbar(
                    `Instance and Filter Data Submited Successfully but Error sending data to post submit webhook endpoint:${errorMessage}`,
                    {
                        variant: 'error',
                        ...snackbarOptions
                    }
                );
            } else {
                enqueueSnackbar('Instance and Filter Data Submited Successfully', {
                    variant: 'success',
                    ...snackbarOptions
                });
            }
            getTypeInstanceVersionList(instanceView, typeInstanceData);
            setHasDraftInstance(true);
            setIsFormEditable(true);
            setTypeInstanceFiltersData(filterInstanceDetails);
            setLastSavedDraftFilterData(filterInstanceDetails);
            setFilterFormData({
                ...filterFormData,
                formData: filterInstanceDetails
            });
            setTypeInstanceData(instanceDetails);
            setLastSavedDraftData(instanceDetails);
            resetUnsavedForm();

            if (creationChoice) navigateToInstance(instanceDetails.id);
        } catch (err) {
            console.error('Error in onTypeInstaceFilterDataSubmit:', err);
            enqueueSnackbar('Error submitting instance and filter data', {
                variant: 'error',
                ...snackbarOptions
            });
        }
    };

    const onTypeInstaceDataSubmit = async (formDetails = {}, e = {}, jMeta) => {
        const { nativeEvent: { submitter: { name } = {} } = {} } = e;
        if (name === 'saveAsPublish') {
            publishInstance();
        } else {
            setIsSaving(true);
            try {
                const { formData = {} } = formDetails;
                const formMetaData = jMeta || typeInstanceData.j_meta;

                formMetaData.isActive = isActive;

                if (startDate && startDate.$d && startDate.$d.toISOString()) {
                    formMetaData.active_start_time = startDate.$d.toISOString();
                } else {
                    formMetaData.active_start_time = startDate;
                }
                if (endtDate && endtDate.$d && endtDate.$d.toISOString()) {
                    formMetaData.active_end_time = endtDate.$d.toISOString();
                } else {
                    formMetaData.active_end_time = endtDate;
                }

                const finalBody = {
                    [systemProperties.J_JSON]: formData,
                    [systemProperties.J_META]: { inheritsInstance: creationChoice ? true : formMetaData.inheritsInstance, ...formMetaData }
                };
                const api = creationChoice ? createTypeInstance : updateTypeInstance;
                if (typeSchema && typeSchema.j_hasFilters && filterFormData) {
                    filterFormData.instanceApiBody = finalBody;
                    onTypeInstaceFilterDataSubmit();
                } else {
                    const response = await upsertInstanceDetails(api, finalBody);
                    const { data } = response;
                    savedInstanceId = data.id;
                    const publishWebhook = data?.PublishWebhook;
                    if (publishWebhook?.status === 'success') {
                        enqueueSnackbar('Instance Data Submited Successfully and data sent to post submit webhook endpoint', {
                            variant: 'success',
                            ...snackbarOptions
                        });
                    } else if (publishWebhook?.status === 'error') {
                        const errorMessage = publishWebhook?.message || '';
                        enqueueSnackbar(
                            `Instance Data Submited Successfully but Error sending data to post submit webhook endpoint: ${errorMessage}`,
                            {
                                variant: 'error',
                                ...snackbarOptions
                            }
                        );
                    } else {
                        enqueueSnackbar('Instance Data Submited Successfully', {
                            variant: 'success',
                            ...snackbarOptions
                        });
                    }
                    setHasDraftInstance(true);
                    getTypeInstanceVersionList(instanceView, data);
                    setTypeInstanceData(data);
                    setLastSavedDraftData(data);
                    setIsFormEditable(true);
                    resetUnsavedForm();

                    if (creationChoice) navigateToInstance(savedInstanceId);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setIsSaving(false);
            }
        }
    };

    if (!typeSchema) {
        return null;
    }

    const { j_meta: typeInstanceFormMetaData = {} } = typeInstanceData || {};
    const { j_json_schema: typeFilterSchema = {} } = filterSchema || {};

    const typeFormSchema = {
        type: 'object',
        title: 'Instance Body',
        properties: jrefSchema.properties
    };

    const typeFormFilterSchema = filterSchema ? { type: 'object', properties: typeFilterSchema.properties } : {};

    const { j_meta: typeMetaFormData, ...finalTypeInstanceFormData } = {
        j_meta: typeInstanceFormMetaData,
        ...createFormDataFromSelectedInstance()
    };
    const finalTypeInstanceFilterFormData = filterSchema ? typeInstanceFiltersData : {};

    const genereateFeedById = () => {
        window.open(`${feedBaseURL}/${id}?db_env=${instanceView}`);
    };
    const genereateFeedByFilters = () => {
        const urlObj = new URL(feedBaseURL);
        urlObj.searchParams.append('db_env', instanceView);
        const { j_json_schema: { properties = {} } = {} } = filterSchema || {};
        Object.keys(properties).forEach((key) => {
            if (key !== 'instance' && key !== 'j_filterInstanceHash' && typeInstanceFiltersData[key]) {
                urlObj.searchParams.append(key, typeInstanceFiltersData[key]);
            }
        });
        window.open(urlObj.href);
    };

    const getPublishedOrDraftedVersion = (e, buttonClicked) => {
        setIsFormEditable(buttonClicked === DRAFTS);
        setInstanceView(buttonClicked);
        getTypeInstanceById(client, type, id, { db_env: buttonClicked })
            // .then((res) => res.json())
            .then((instanceData) => {
                setTypeInstanceData(instanceData.data);
                setIsActive(instanceData.data.j_meta.isActive);
                setStartDate(instanceData.data.j_meta.active_start_time);
                setEndDate(instanceData.data.j_meta.active_end_time);
                getTypeInstanceVersionList(buttonClicked, instanceData.data);
                enqueueSnackbar(`Rendererd ${buttonClicked} version of type instance`, {
                    variant: 'success',
                    ...snackbarOptions
                });
            });
    };

    const handleVersionSelect = ({ version, index } = {}) => {
        if (!version) return;
        setIsFormEditable(instanceView === DRAFTS && index === 0);
        setSelectedVersionIndex(index);
        setTypeInstanceData({ ...version, id: instId });
        setIsActive(version.j_meta.isActive);
        setStartDate(version.j_meta.active_start_time);
        setEndDate(version.j_meta.active_end_time);
    };

    const handleDateTimeChange = (a, b) => {
        const formattedValue = b && b.$d && b.$d.toISOString ? b.$d.toISOString() : b || '';
        if (a === 'start_date') {
            setStartDate(b || '');
            setTypeInstanceData((prev) => ({
                ...prev,
                [systemProperties.J_META]: {
                    ...((prev || {})[systemProperties.J_META] || {}),
                    active_start_time: formattedValue
                }
            }));
        } else {
            setEndDate(b || '');
            setTypeInstanceData((prev) => ({
                ...prev,
                [systemProperties.J_META]: {
                    ...((prev || {})[systemProperties.J_META] || {}),
                    active_end_time: formattedValue
                }
            }));
        }
    };

    const handleIsActive = (ev) => {
        const checked = ev.target.checked;
        setIsActive(checked);
        setTypeInstanceData((prev) => ({
            ...prev,
            [systemProperties.J_META]: {
                ...((prev || {})[systemProperties.J_META] || {}),
                isActive: checked
            }
        }));
    };

    const getFeedByButtons = () => (
        <Grid item xs={12}>
            <SubCard title="Generate Feed">
                <div className="sub_button">
                    <button
                        disabled={creationChoice}
                        type="button"
                        className="btn btn-info full-width no-margin mb-16"
                        onClick={genereateFeedById}
                    >
                        <img src="/id.png" alt="Jarvis Portal" /> By ID
                    </button>
                    {hasFilters && (
                        <button
                            disabled={creationChoice || !hasFilters}
                            type="button"
                            className="btn btn-info full-width no-margin"
                            onClick={genereateFeedByFilters}
                        >
                            <img src="/filter.png" alt="Jarvis Portal" /> By Filters
                        </button>
                    )}
                </div>
            </SubCard>
        </Grid>
    );

    const renderTypeInstanceForm = () => {
        if (useJsonEditor) {
            return (
                <Grid item xs={12}>
                    {!isFormEditable && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            icon={<LockOutlinedIcon />}
                            style={{ marginBottom: 12 }}
                            sx={{
                                '& .MuiAlert-message': { color: '#d32f2f' },
                                '& .MuiAlert-icon': { color: '#d32f2f' },
                                width: 'fit-content'
                            }}
                        >
                            View only: this view is not editable
                        </Alert>
                    )}
                    <JsonEditorForm
                        {...{
                            finalTypeInstanceFormData: { j_meta: typeMetaFormData, ...finalTypeInstanceFormData },
                            hasDraftInstance,
                            onSubmit: onTypeInstaceDataSubmit
                        }}
                    />
                </Grid>
            );
        }
        const finalFormData = { ...finalTypeInstanceFormData };

        return (
            <Grid item xs={12}>
                <div className="form_container" style={{ position: 'relative' }}>
                    {/* <span>{`Type Instance Details for --->  ${type} for id --> ${id}`}</span> */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        {!isFormEditable && (
                            <Alert
                                severity="error"
                                variant="outlined"
                                icon={<LockOutlinedIcon />}
                                style={{ marginBottom: 0 }}
                                sx={{ '& .MuiAlert-message': { color: '#d32f2f' }, '& .MuiAlert-icon': { color: '#d32f2f' } }}
                            >
                                View only: this view is not editable
                            </Alert>
                        )}
                    </div>
                    <Divider />
                    <fieldset disabled={!isFormEditable}>
                        <Accordion defaultExpanded={creationChoice} className="accordion1">
                            <AccordionSummary expandIcon={<ExpandMoreIcon />} id="metaForm" className="accordionHead">
                                <Grid item xs={12}>
                                    <div className="MuiBox-root css-636293">
                                        <h5 className="MuiTypography-root MuiTypography-h5 css-biawho-MuiTypography-root">Instance Meta</h5>
                                    </div>
                                </Grid>
                            </AccordionSummary>
                            <AccordionDetails className="accordionBody">
                                <CustomForm
                                    uiSchema={instanceMetaUiSchema}
                                    schema={jmetaSchema}
                                    formData={typeMetaFormData}
                                    onChange={({ formData }) => {
                                        setTypeInstanceData({ ...typeInstanceData, j_meta: formData });
                                        onFormChange();
                                    }}
                                    formClassName={`meta ${isActive ? '' : 'inActiveForm'}`}
                                />
                            </AccordionDetails>
                        </Accordion>
                        <RootInstanceContext.Provider
                            value={{
                                contextInfo: {
                                    instanceData: typeInstanceData,
                                    parentData: parentInstance,
                                    isInheritForm: true,
                                    isInstanceUpdateRequest: !creationChoice,
                                    instanceSchema: typeInstanceSchema.j_json_schema
                                }
                            }}
                        >
                            <CustomForm
                                uiSchema={instanceBobyUiSchema}
                                schema={typeFormSchema}
                                formData={finalFormData}
                                onSubmit={onTypeInstaceDataSubmit}
                                onChange={({ formData }) => {
                                    setTypeInstanceData((prev) => ({
                                        ...prev,
                                        j_json: formData
                                    }));
                                    onFormChange();
                                }}
                                formClassName={`body ${isActive ? '' : 'inActiveForm'}`}
                            >
                                <div className="footerBottom">
                                    <div className="button_container">
                                        <button
                                            title={disableSubmitButton ? 'wait...... page is still loading' : ''}
                                            disabled={disableSaveAsDraftButton}
                                            name="saveAsDraft"
                                            type="submit"
                                            className="btn button1"
                                        >
                                            Save as Draft
                                        </button>
                                        <button
                                            title={
                                                disableSubmitButton
                                                    ? 'please save the instance first'
                                                    : isFormDirty
                                                    ? 'Save your current changes to enable the publish button'
                                                    : ''
                                            }
                                            disabled={disablePublishButton}
                                            name="saveAsPublish"
                                            type="submit"
                                            className="btn button2"
                                        >
                                            publish
                                        </button>
                                        {/* {!disablePublishButton && (
                                            <span className="publish-changes-hint">
                                                {isMainDirtyForPublish && isFilterDirtyForPublish
                                                    ? 'main + filter changed'
                                                    : isMainDirtyForPublish
                                                    ? 'main form changed'
                                                    : 'filter changed'}
                                            </span>
                                        )} */}
                                    </div>
                                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                                        <div className="startdateEnd">
                                            <FormControlLabel
                                                control={<Switch checked={isActive} name="isActive" onChange={handleIsActive} />}
                                                label="Is Active"
                                            />
                                            <div className="schedule">
                                                <DateTimePicker
                                                    disablePast
                                                    label="Active Start Time"
                                                    value={startDate}
                                                    onChange={(newValue) => handleDateTimeChange('start_date', newValue)}
                                                    renderInput={(params) => <TextField {...params} />}
                                                />
                                            </div>
                                            <div className="schedule">
                                                <DateTimePicker
                                                    disablePast
                                                    label="Active End Time"
                                                    value={endtDate}
                                                    onChange={(newValue) => handleDateTimeChange('end_date', newValue)}
                                                    renderInput={(params) => <TextField {...params} />}
                                                />
                                            </div>
                                        </div>
                                    </LocalizationProvider>
                                </div>
                            </CustomForm>
                        </RootInstanceContext.Provider>
                    </fieldset>
                </div>
            </Grid>
        );
    };

    const renderVersionDropdown = () => (
        <TypeInstanceVersionDropdown
            versions={typeInstanceVersionList}
            selectedId={typeInstanceData?.id}
            onSelectVersion={handleVersionSelect}
            formatVersionLabel={formatTypeInstanceVersionLabel}
            disableSetCurrentVersion={instanceView === DRAFTS && selectedVersionIndex === 0}
            onSetCurrentVersion={() => {
                const formData = {
                    ...typeInstanceData.j_json
                };
                const jMeta = { ...typeInstanceData.j_meta, j_save_old_version: true };
                onTypeInstaceDataSubmit({ formData }, {}, jMeta);
            }}
        />
    );

    const renderFilterForm = () => (
        <fieldset disabled={!isFormEditable}>
            <CustomForm
                uiSchema={uiFilterSchema}
                schema={typeFormFilterSchema}
                formData={filterFormData.formData}
                onChange={(data) => {
                    setFilterFormData({ ...filterFormData, formData: data.formData });
                    setTypeInstanceFiltersData(data.formData);
                    onFormChange();
                }}
            >
                <button style={{ display: 'none' }} type="submit" className="btn btn-info">
                    Submit Filters
                </button>
            </CustomForm>
        </fieldset>
    );

    const renderSidebar = () => (
        <RightSideBarComponent
            closeSideBar={closeSideBar}
            isFilteredInstance={typeSchema.j_hasFilters}
            setCloseSideBar={setCloseSideBar}
            setCloseFilterSideBar={setCloseFilterSideBar}
            setCloseSettingSideBar={setCloseSettingSideBar}
            showDiscard={hasPublishedInstance}
        >
            {!closeSettingSideBar && (
                <>
                    <InstanceViewButtons {...{ instanceView, getPublishedOrDraftedVersion, hasPublishedInstance }} />
                    {typeInstanceVersionList.length > 0 && renderVersionDropdown()}
                    {getFeedByButtons()}
                </>
            )}
            {!closeFilterSideBar && (
                <Grid item xs={12}>
                    <SubCard title="Filters for this Instance">{renderFilterForm()}</SubCard>
                </Grid>
            )}
        </RightSideBarComponent>
    );

    return (
        <>
            <RightSidebarContext.Provider
                value={{
                    typeSchema: typeInstanceSchema,
                    typeInstanceData,
                    draftVersionList,
                    publishedVersionList
                }}
            >
                {renderSidebar()}
            </RightSidebarContext.Provider>
            <div className="bredcrum">
                <Link to={`/${client}/${type}`}>{typeInstanceSchema.j_meta.displayName}</Link>
                <span>&gt;</span>
                {id && typeMetaFormData.displayName}
                {id && <span>&gt;</span>}
                {`${id ? 'update instance' : 'create instance'}`}
            </div>
            {!creationChoice && role !== 'isEditor' && (
                <div className="toggle_btn">
                    <ToggleButtonGroup
                        color="primary"
                        value={useJsonEditor ? 'json_editor' : 'json_form'}
                        exclusive
                        onChange={(e, buttonClicked) => setUseJsonEditor(buttonClicked === 'json_editor')}
                    >
                        <ToggleButton value="json_form">Form View</ToggleButton>
                        <ToggleButton value="json_editor">JSON View</ToggleButton>
                    </ToggleButtonGroup>
                </div>
            )}
            <Grid container spacing={gridSpacing} style={{ position: 'relative' }}>
                {renderTypeInstanceForm()}
            </Grid>
        </>
    );
};

InheritInstance.propTypes = {
    creationChoice: PropTypes.bool,
    typeInstance: PropTypes.shape({}),
    typeSchema: PropTypes.shape({}),
    filterInstance: PropTypes.shape({}),
    publishedFilterInstance: PropTypes.shape({}),
    filterSchema: PropTypes.shape({}),
    hasDraftInstance: PropTypes.bool,
    hasPublishedInstance: PropTypes.bool,
    onFormChange: PropTypes.func,
    resetUnsavedForm: PropTypes.func
};
InheritInstance.defaultProps = {
    creationChoice: false,
    typeInstance: {},
    typeSchema: {},
    filterInstance: {},
    publishedFilterInstance: null,
    filterSchema: {},
    hasDraftInstance: false,
    hasPublishedInstance: false,
    onFormChange: () => {},
    resetUnsavedForm: () => {}
};

export default InheritInstance;
