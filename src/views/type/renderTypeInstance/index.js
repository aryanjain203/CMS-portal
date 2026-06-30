import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';

import InstanceCreationChoices from './InstanceCreationChoices';
import RenderTypeInstance from './RenderTypeInstance';
import InheritInstance from './InheritInstance';
import { useParams } from 'react-router';
import { getTypeSchema } from 'network/lib/type';
import { getTypeInstanceByFilters, getTypeInstanceById } from 'network/lib/typeInstance';
import { DRAFTS, PUBLISHED } from 'utils/constants';
import CustomLoader from 'views/common/CustomLoader';
import { useSnackbar } from 'notistack';
import UnsavedAlertDialog from 'views/common/UnsavedAlertDialog';

const Index = (props) => {
    const { isCreateInstanceRoute } = props;
    const { client, type, id } = useParams();
    const { enqueueSnackbar } = useSnackbar();

    const [loading, setLoading] = useState(false);
    const [unsavedForm, setUnsavedForm] = useState(false);

    const [creationChoiceAndSelectedInstance, setCreationChoiceAndSelectedInstance] = useState({});
    const [typeSchema, setTypeSchema] = useState({});
    const [typeInstance, setTypeInstance] = useState({});
    const [filterSchema, setFilterSchema] = useState({});
    const [filterInstance, setFilterInstance] = useState({});
    const [publishedFilterInstance, setPublishedFilterInstance] = useState(null);
    const [inheritsInstance, setInheritsInstance] = useState(false);
    const [hasDraftInstance, setHasDraftInstance] = useState(false);
    const [hasPublishedInstance, setHasPublishedInstance] = useState(false);

    const getFiltersSchemaAndInstance = useCallback(() => {
        const promiseArray = [];
        promiseArray.push(getTypeSchema(client, `${type}_filters`, { resolve_refs: true }));
        if (!isCreateInstanceRoute) {
            promiseArray.push(getTypeInstanceByFilters(client, `${type}_filters`, { instance: id, onlyone: true, db_env: DRAFTS }));
            promiseArray.push(getTypeInstanceByFilters(client, `${type}_filters`, { instance: id, onlyone: true, db_env: PUBLISHED }));
        }
        Promise.allSettled(promiseArray).then((allResponses) => {
            const [filterSchemaResult, filterInstanceResult, publishedFilterResult] = allResponses;
            if (filterSchemaResult.status === 'fulfilled') {
                setFilterSchema(filterSchemaResult.value.data);
            }
            if (!isCreateInstanceRoute) {
                if (filterInstanceResult?.status === 'fulfilled') {
                    setFilterInstance(filterInstanceResult.value.data);
                }
                if (publishedFilterResult?.status === 'fulfilled') {
                    setPublishedFilterInstance(publishedFilterResult.value.data);
                }
            }
        });
    }, [client, id, isCreateInstanceRoute, type]);

    const handlingForFailedPromises = (promiseArray) => promiseArray.map((p) => p.catch((error) => null));

    function handleKeyDown(event) {
        if (event.keyCode === 13) {
            event.preventDefault();
        }
    }

    useEffect(() => {
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        setLoading(true);
        const promiseArray = [];
        promiseArray.push(getTypeSchema(client, type, { resolve_refs: true }));
        if (!isCreateInstanceRoute) {
            promiseArray.push(getTypeInstanceById(client, type, id));
            promiseArray.push(getTypeInstanceById(client, 'draft', id));
            promiseArray.push(getTypeInstanceById(client, type, id, { db_env: PUBLISHED }));
        }
        Promise.all(handlingForFailedPromises(promiseArray))
            .then((allResponses) => {
                setLoading(false);

                const [typeSchemaResponse = {}, ...rest] = allResponses;
                if (typeSchemaResponse) {
                    const { data: schemaData = {} } = typeSchemaResponse;

                    setTypeSchema(schemaData);
                    if (schemaData.j_hasFilters) {
                        getFiltersSchemaAndInstance();
                    }
                    if (!isCreateInstanceRoute) {
                        const [typeInstanceResponse = {}, draftInstanceResponse, publishedInstanceResponse] = rest;

                        const { data = {} } = typeInstanceResponse;
                        setTypeInstance(data);
                        setInheritsInstance(data.j_meta.inheritsInstance);
                        setHasDraftInstance(!!draftInstanceResponse);
                        getTypeInstanceById(client, type, id, { db_env: PUBLISHED });
                        setHasPublishedInstance(!!publishedInstanceResponse);
                    }
                }
            })
            .catch((err) => {
                setLoading(false);
                const { response: { data = {} } = {} } = err;

                enqueueSnackbar(`Error while getting type instance details : ${err.message || data.message}`, {
                    variant: 'error'
                });
            });
    }, [client, getFiltersSchemaAndInstance, id, isCreateInstanceRoute, type]);

    const resetUnsavedForm = () => {
        setUnsavedForm(false);
    };

    const onFocusHandler = (id) => {
        if (id) {
            setUnsavedForm(true);
        }
    };

    const onFormChange = () => {
        setUnsavedForm(true);
    };

    const getEditPageView = () => {
        const props = {
            filterInstance,
            publishedFilterInstance,
            filterSchema,
            typeSchema,
            typeInstance,
            hasDraftInstance,
            hasPublishedInstance,
            onFocusHandler,
            onFormChange,
            resetUnsavedForm
        };
        if (inheritsInstance) {
            return <InheritInstance {...props} />;
        }
        return <RenderTypeInstance {...props} />;
    };

    const getCreatePageView = () => {
        const { typeInstance, choice } = creationChoiceAndSelectedInstance;
        const props = {
            typeSchema,
            typeInstance,
            creationChoice: choice,
            filterSchema,
            onFocusHandler,
            onFormChange,
            resetUnsavedForm
        };
        switch (choice) {
            case 'inherit':
                return <InheritInstance {...props} />;
            case 'blank':
                return <RenderTypeInstance {...props} />;
            case 'copy':
                return <RenderTypeInstance {...props} />;
            default:
                return <InstanceCreationChoices setCreationChoiceAndSelectedInstance={setCreationChoiceAndSelectedInstance} />;
        }
    };

    if (loading) {
        return <CustomLoader message="Loading" />;
    }
    return (
        <>
            {!creationChoiceAndSelectedInstance.choice && <UnsavedAlertDialog isBlocking={unsavedForm} />}

            {isCreateInstanceRoute ? getCreatePageView() : getEditPageView()}
        </>
    );
};

Index.propTypes = {
    isCreateInstanceRoute: PropTypes.bool
};
Index.defaultProps = {
    isCreateInstanceRoute: false
};

export default Index;
