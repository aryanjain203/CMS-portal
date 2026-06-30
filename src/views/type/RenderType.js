import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import './RenderType.scss';
import InstanceDataGrid from 'ui-component/atoms/InstanceDataGrid';
import SearchControlsComponent from './components/SearchControlsComponent';
import FloatingBulkActions from './components/FloatingBulkActions';
import BulkActivationDialog from './components/BulkActivationDialog';
import FooterActions from './components/FooterActions';
import WarningPopUp from './WarningPopUp';
import { Grid, Divider, Box, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import { gridSpacing } from 'store/constant';
import { getTypeInstanceByFilters, getTypeInstanceById } from 'network/lib/typeInstance';
import createBulkHandlers from './handlers';
import { getTypeSchema } from 'network/lib/type';
import CustomLoader from 'views/common/CustomLoader';
import AlertDialog from 'views/common/AlertDialog';
import { useSelector } from 'react-redux';
import { hasBulkCreatePermission } from 'utils/common';
import { FilterWarning } from 'utils/constants';
import _startCase from 'lodash.startcase';

const RenderType = () => {
    const excludedFilterColumns = ['instance', 'j_filterInstanceHash'];

    // Local ResultsInfo component
    const ResultsInfo = ({ filteredCount, totalCount, showPublishedOnly, publishedCount, selectedCount, checkingPublishedStatus }) => (
        <Box sx={{ mb: 1 }}>
            <Typography variant="caption" color="text.secondary">
                {`Showing ${filteredCount} of ${totalCount} instances`}
                {showPublishedOnly ? ` (${publishedCount} published)` : ''}
                {selectedCount > 0 ? ` • ${selectedCount} selected` : ''}
                {checkingPublishedStatus ? ' • Checking published status...' : ''}
            </Typography>
        </Box>
    );

    const { enqueueSnackbar } = useSnackbar();
    const params = useParams();
    const { client, type } = params;

    const [loading, setLoading] = useState(false);
    const [instanceList, setInstanceList] = useState([]);
    const [filteredInstanceList, setFilteredInstanceList] = useState([]);
    const [typeFilterSchema, setTypeFilterSchema] = useState({});
    const [typeSchema, setTypeSchema] = useState({ id: '', j_meta: { displayName: type.replaceAll('_', ' ') } });
    const [showArchivedInstance, setShowArchivedInstance] = useState(false);
    const [showPublishedOnly, setShowPublishedOnly] = useState(false);
    const [publishedInstancesCache, setPublishedInstancesCache] = useState(new Set());
    const [checkingPublishedStatus, setCheckingPublishedStatus] = useState(false);
    const [sortField, setSortField] = useState('j_created');
    const [sortOrder, setSortOrder] = useState('desc');

    // Search mode state
    const [searchMode, setSearchMode] = useState(null); // 'filter', 'properties', 'table_columns', or 'advanced'

    // Bulk selection state - enabled by default now
    const [selectedInstances, setSelectedInstances] = useState([]);
    const [bulkActionLoading, setBulkActionLoading] = useState(false);

    // Dialog states
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [publishDialogOpen, setPublishDialogOpen] = useState(false);

    // Bulk activation/deactivation states
    const [bulkActivationDialogOpen, setBulkActivationDialogOpen] = useState(false);
    const [isActive, setIsActive] = useState(true);
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [updateMode, setUpdateMode] = useState('draft'); // 'draft' or 'published' - will be updated based on showPublishedOnly

    // Right sidebar state for bulk actions
    const [showBulkActionsSidebar, setShowBulkActionsSidebar] = useState(false);

    const userData = useSelector((state) => state.user);
    const [laterFilterEnabled, setLaterFilterEnabled] = useState(false);
    const [isNotificationExpanded, setIsNotificationExpanded] = useState(true);

    // Filter operators moved to utils

    // Function to check published status of instances
    const checkPublishedStatus = async (instances) => {
        if (!instances || instances.length === 0) return new Set();

        setCheckingPublishedStatus(true);
        const publishedSet = new Set();

        try {
            // Check published status for each instance
            const publishedChecks = instances.map(async (instance) => {
                try {
                    await getTypeInstanceById(client, type, instance.id, { db_env: 'published' });
                    return instance.id; // If no error, instance is published
                } catch (error) {
                    // If 404 or any error, instance is not published
                    return null;
                }
            });

            const results = await Promise.all(publishedChecks);
            results.forEach((instanceId) => {
                if (instanceId) {
                    publishedSet.add(instanceId);
                }
            });
        } catch (error) {
            console.error('Error checking published status:', error);
        } finally {
            setCheckingPublishedStatus(false);
        }

        return publishedSet;
    };

    // Bulk selection functions
    const handleSelectionChange = (selectionModel) => {
        setSelectedInstances(selectionModel);
        setShowBulkActionsSidebar(selectionModel.length > 0);
        // Reset activation dialog state when selection changes
        if (selectionModel.length === 0) {
            setBulkActivationDialogOpen(false);
            setIsActive(true);
            setStartDate(null);
            setEndDate(null);
            setUpdateMode('draft');
        }
    };

    const refreshInstanceList = () => {
        const payload = {
            search_in_self: true,
            has_filters: true
        };

        if (!showArchivedInstance) {
            payload.j_archived = 'false_or_null';
        }

        getTypeInstanceByFilters(client, type, payload)
            .then((response) => {
                const { data: resTypeInstances } = response;
                setInstanceList(resTypeInstances || []);
                setFilteredInstanceList(resTypeInstances || []);
            })
            .catch((err) => {
                const { response: { data = {} } = {} } = err;
                enqueueSnackbar(`Error refreshing instances: ${data.message || data}`, {
                    variant: 'error'
                });
            });
    };

    // Bulk action functions (delegated to handlers)
    const { handleBulkDelete, handleBulkPublish, handleBulkActivationDeactivation } = createBulkHandlers({
        client,
        type,
        enqueueSnackbar,
        refreshInstanceList,
        setSelectedInstances,
        setShowBulkActionsSidebar,
        setBulkActionLoading,
        closeBulkActivationDialog: () => setBulkActivationDialogOpen(false),
        getSelectedInstances: () => selectedInstances,
        getIsActive: () => isActive,
        getStartDate: () => startDate,
        getEndDate: () => endDate,
        getUpdateMode: () => updateMode
    });

    const getTypeFilterSchema = () => {
        getTypeSchema(client, `${type}_filters`)
            .then((response) => {
                if (response.data) {
                    const { j_json_schema: { properties = {} } = {} } = response.data;
                    setTypeFilterSchema(properties);
                }
            })
            .catch((err) => {
                setLoading(false);
                const { data = {} } = err.response;

                enqueueSnackbar(`Error while getting type filter schema : ${data.message}`, {
                    variant: 'error'
                });
            });
    };

    const handleCloseBulkActivationDialog = () => {
        setBulkActivationDialogOpen(false);
        setIsActive(true);
        setStartDate(null);
        setEndDate(null);
        setUpdateMode('draft');
    };

    // Update updateMode when showPublishedOnly changes - always default to draft
    useEffect(() => {
        setUpdateMode('draft');
    }, [showPublishedOnly]);

    useEffect(() => {
        setLoading(true);

        // Reset search mode when navigating to a different type
        setSearchMode(null);
        setShowPublishedOnly(false);
        setPublishedInstancesCache(new Set());

        const getTypeSchemaDetails = getTypeSchema(client, type);

        const payload = {
            search_in_self: true,
            has_filters: true
        };

        if (!showArchivedInstance) {
            payload.j_archived = 'false_or_null';
        }

        const getTypeInstances = getTypeInstanceByFilters(client, type, payload);

        const promiseArray = [getTypeSchemaDetails, getTypeInstances];

        Promise.allSettled(promiseArray).then(([typeSchemaResult, typeInstancesResult]) => {
            setLoading(false);

            const { value: { data: resTypeSchema } = {} } = typeSchemaResult;

            if (typeSchemaResult.status === 'fulfilled') {
                setTypeSchema(resTypeSchema || {});

                // Set laterFilterEnabled from API response
                const isLaterFilter = resTypeSchema?.laterFilterEnabled || false;
                setLaterFilterEnabled(isLaterFilter);

                if (resTypeSchema.j_hasFilters) {
                    getTypeFilterSchema();
                } else {
                    setTypeFilterSchema({});
                }
            } else if (typeSchemaResult.status === 'rejected') {
                const { response: { data = {} } = {} } = typeSchemaResult.reason;

                enqueueSnackbar(`Error while getting type : ${data.message || data}`, {
                    variant: 'error'
                });
            }

            if (typeInstancesResult.status === 'fulfilled') {
                const { value: { data: resTypeInstances } = {} } = typeInstancesResult;

                setInstanceList(resTypeInstances || []);
                setFilteredInstanceList(resTypeInstances || []);
            } else if (typeInstancesResult.status === 'rejected') {
                const { response: { data = {} } = {} } = typeInstancesResult.reason;

                enqueueSnackbar(
                    `Error while getting type instances ${resTypeSchema?.j_hasFilters ? 'and its filters details' : ''}: ${
                        data.message || data
                    }`,
                    {
                        variant: 'error'
                    }
                );
            }
        });
    }, [client, type, showArchivedInstance]);

    // Handle published toggle changes
    useEffect(() => {
        const handlePublishedToggle = async () => {
            if (showPublishedOnly && instanceList.length > 0) {
                // Check published status when toggle is turned on
                const publishedSet = await checkPublishedStatus(instanceList);
                setPublishedInstancesCache(publishedSet);
            } else if (!showPublishedOnly) {
                // Clear cache when toggle is turned off
                setPublishedInstancesCache(new Set());
            }
        };

        handlePublishedToggle();
    }, [showPublishedOnly, instanceList]);

    // Auto-apply published filter when showPublishedOnly changes
    useEffect(() => {
        if (!searchMode && showPublishedOnly && !checkingPublishedStatus) {
            // Apply published filter when no other search mode is selected but published toggle is on
            const filtered = instanceList.filter((instance) => publishedInstancesCache.has(instance.id));
            setFilteredInstanceList(filtered);
        } else if (!searchMode && !showPublishedOnly) {
            // Reset to show all instances when no search mode is selected and published toggle is off
            setFilteredInstanceList(instanceList);
        }
    }, [instanceList, showPublishedOnly, publishedInstancesCache, checkingPublishedStatus, searchMode]);

    const sortFieldOptions = useMemo(() => {
        const baseColumns = [
            { value: 'displayName', label: 'Display Name' },
            { value: 'description', label: 'Description' },
            { value: 'isActive', label: 'Status' }
        ];

        const filterColumns = Object.keys(typeFilterSchema || {})
            .filter((key) => !excludedFilterColumns.includes(key))
            .map((key) => ({ value: key, label: _startCase(key) }));

        const uniqueColumns = [...baseColumns, ...filterColumns].filter(
            (column, index, array) => index === array.findIndex((item) => item.value === column.value)
        );

        return [{ value: 'j_created', label: 'Created Date' }, { value: 'j_updated', label: 'Updated Date' }, ...uniqueColumns];
    }, [typeFilterSchema]);

    const getSortValue = (instance, field) => {
        const dateFieldMap = {
            j_created: [instance?.j_created, instance?.j_createdAt, instance?.createdAt],
            j_updated: [instance?.j_updated, instance?.j_updatedAt, instance?.updatedAt]
        };

        if (field === 'displayName') {
            return instance?.j_meta?.displayName || instance?.displayName || '';
        }

        if (dateFieldMap[field]) {
            const dateValue = dateFieldMap[field].find((value) => value);
            const parsedDate = dateValue ? new Date(dateValue).getTime() : 0;
            return Number.isNaN(parsedDate) ? 0 : parsedDate;
        }

        const fieldValue = instance?.j_filterInfo?.[field] ?? instance?.j_meta?.[field] ?? instance?.[field];

        if (typeof fieldValue === 'boolean') {
            return fieldValue ? 1 : 0;
        }

        return (fieldValue || '').toString().toLowerCase();
    };

    const sortedInstanceList = useMemo(() => {
        const sortedList = [...(filteredInstanceList || [])];

        sortedList.sort((a, b) => {
            const first = getSortValue(a, sortField);
            const second = getSortValue(b, sortField);

            if (typeof first === 'number' && typeof second === 'number') {
                return sortOrder === 'asc' ? first - second : second - first;
            }

            const compared = String(first).localeCompare(String(second));
            return sortOrder === 'asc' ? compared : -compared;
        });

        return sortedList;
    }, [filteredInstanceList, sortField, sortOrder]);

    return (
        <>
            {/* Direct Circular Icons - appear on right side when instances are selected */}
            {selectedInstances.length > 0 && (
                <FloatingBulkActions
                    bulkActionLoading={bulkActionLoading}
                    isActive={isActive}
                    onPublishClick={() => setPublishDialogOpen(true)}
                    onDeleteClick={() => setDeleteDialogOpen(true)}
                    onActivateClick={() => setBulkActivationDialogOpen(true)}
                />
            )}

            <Grid container spacing={gridSpacing}>
                <Grid item xs={12}>
                    <div className="info_row">
                        <Grid item xs={6}>
                            <h2>{typeSchema.j_meta.displayName}</h2>
                        </Grid>
                        <Grid item xs={6} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            {/* Small notification indicator */}
                            {laterFilterEnabled && (
                                <WarningPopUp
                                    setIsNotificationExpanded={setIsNotificationExpanded}
                                    isNotificationExpanded={isNotificationExpanded}
                                    FilterWarning={FilterWarning}
                                />
                            )}
                        </Grid>
                    </div>
                    <Divider />

                    {/* Search Controls Component */}
                    <SearchControlsComponent
                        searchMode={searchMode}
                        setSearchMode={setSearchMode}
                        instanceList={instanceList}
                        setFilteredInstanceList={setFilteredInstanceList}
                        showPublishedOnly={showPublishedOnly}
                        publishedInstancesCache={publishedInstancesCache}
                        checkingPublishedStatus={checkingPublishedStatus}
                        typeSchema={typeSchema}
                        typeFilterSchema={typeFilterSchema}
                        sortField={sortField}
                        setSortField={setSortField}
                        sortOrder={sortOrder}
                        setSortOrder={setSortOrder}
                        sortFieldOptions={sortFieldOptions}
                    />

                    {loading && <CustomLoader message="Loading" />}
                    {checkingPublishedStatus && showPublishedOnly && <CustomLoader message="Checking published status..." />}
                    {!loading &&
                        !checkingPublishedStatus &&
                        (() => {
                            if (filteredInstanceList && filteredInstanceList.length > 0) {
                                return (
                                    <InstanceDataGrid
                                        tableData={sortedInstanceList}
                                        client={client}
                                        type={type}
                                        typeFilterSchema={typeFilterSchema}
                                        enableBulkSelection
                                        onSelectionChange={handleSelectionChange}
                                    />
                                );
                            }
                            if (instanceList.length > 0) {
                                return (
                                    <Typography variant="body1" sx={{ textAlign: 'center', py: 4 }}>
                                        {showPublishedOnly
                                            ? 'No published instances found.'
                                            : 'No instances match the current filters. Try adjusting your search criteria.'}
                                    </Typography>
                                );
                            }
                            return 'no instance right now, please create an instance';
                        })()}

                    {/* Results Info */}
                    <ResultsInfo
                        filteredCount={filteredInstanceList.length}
                        totalCount={instanceList.length}
                        showPublishedOnly={showPublishedOnly}
                        publishedCount={publishedInstancesCache.size}
                        selectedCount={selectedInstances.length}
                        checkingPublishedStatus={checkingPublishedStatus}
                    />

                    {/* Footer with Create/Edit buttons */}
                    <FooterActions
                        loading={loading}
                        client={params.client}
                        type={params.type}
                        typeSchema={typeSchema}
                        userData={userData}
                        hasBulkCreatePermissionFn={hasBulkCreatePermission}
                        showArchivedInstance={showArchivedInstance}
                        setShowArchivedInstance={setShowArchivedInstance}
                        showPublishedOnly={showPublishedOnly}
                        setShowPublishedOnly={setShowPublishedOnly}
                        checkingPublishedStatus={checkingPublishedStatus}
                    />
                </Grid>

                {/* Confirmation Dialogs */}
                <AlertDialog
                    dialogStatus={deleteDialogOpen}
                    title="Confirm Bulk Delete"
                    description={`Are you sure you want to delete ${selectedInstances.length} instance${
                        selectedInstances.length === 1 ? '' : 's'
                    }? This action cannot be undone.`}
                    handleClickDisagree={() => setDeleteDialogOpen(false)}
                    handleClickAgree={() => {
                        handleBulkDelete();
                        setDeleteDialogOpen(false);
                    }}
                />

                <AlertDialog
                    dialogStatus={publishDialogOpen}
                    title="Confirm Bulk Publish"
                    description={`Are you sure you want to publish ${selectedInstances.length} instance${
                        selectedInstances.length === 1 ? '' : 's'
                    }? This will make the current draft versions live.`}
                    handleClickDisagree={() => setPublishDialogOpen(false)}
                    handleClickAgree={() => {
                        handleBulkPublish();
                        setPublishDialogOpen(false);
                    }}
                />

                {/* Bulk Activation/Deactivation Options Dialog */}
                <BulkActivationDialog
                    open={bulkActivationDialogOpen}
                    onClose={handleCloseBulkActivationDialog}
                    isActive={isActive}
                    setIsActive={setIsActive}
                    updateMode={updateMode}
                    setUpdateMode={setUpdateMode}
                    showPublishedOnly={showPublishedOnly}
                    startDate={startDate}
                    setStartDate={setStartDate}
                    endDate={endDate}
                    setEndDate={setEndDate}
                    onSubmit={handleBulkActivationDeactivation}
                    loading={bulkActionLoading}
                />
            </Grid>
        </>
    );
};

export default RenderType;
