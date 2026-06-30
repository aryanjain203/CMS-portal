import {
    getTypeInstanceById,
    updateTypeInstance,
    publishTypeInstance,
    deleteTypeInstance,
    bulkPublishTypeInstance
} from 'network/lib/typeInstance';
import { systemProperties } from 'utils/constants';

// Factory that returns bound bulk handlers for RenderType
const createBulkHandlers = ({
    client,
    type,
    enqueueSnackbar,
    refreshInstanceList,
    setSelectedInstances,
    setBulkActionLoading,
    closeBulkActivationDialog,
    // dynamic getters to avoid stale closures
    getSelectedInstances,
    getIsActive,
    getStartDate,
    getEndDate,
    getUpdateMode
}) => {
    const handleBulkDelete = async () => {
        const selectedInstances = getSelectedInstances();
        setBulkActionLoading(true);
        const promises = selectedInstances.map((instanceId) => deleteTypeInstance(client, type, instanceId));
        try {
            await Promise.all(promises);
            enqueueSnackbar(`${selectedInstances.length} instances deleted successfully`, { variant: 'success' });
            refreshInstanceList();
            setSelectedInstances([]);
        } catch (error) {
            enqueueSnackbar('Error deleting instances', { variant: 'error' });
        } finally {
            setBulkActionLoading(false);
        }
    };

    const handleBulkPublish = async () => {
        const selectedInstances = getSelectedInstances();
        setBulkActionLoading(true);
        const selectedInstancesData = selectedInstances.map((instanceId) => ({ type, id: instanceId }));
        try {
            await bulkPublishTypeInstance(client, type, selectedInstancesData);
            enqueueSnackbar(`${selectedInstances.length} instances published successfully`, { variant: 'success' });
            refreshInstanceList();
            setSelectedInstances([]);
        } catch (error) {
            const { response: { data = {} } = {} } = error || {};
            enqueueSnackbar(`Error publishing instances${data.message ? `: ${data.message}` : ''}`, { variant: 'error' });
        } finally {
            setBulkActionLoading(false);
        }
    };

    const handleBulkActivationDeactivation = async () => {
        const selectedInstances = getSelectedInstances();
        const isActive = getIsActive();
        const startDate = getStartDate();
        const endDate = getEndDate();
        const updateMode = getUpdateMode();

        setBulkActionLoading(true);
        try {
            let successCount = 0;
            let failedCount = 0;
            const startTime = startDate && startDate.$d ? startDate.$d.toISOString() : startDate;
            const endTime = endDate && endDate.$d ? endDate.$d.toISOString() : endDate;

            if (updateMode === 'draft') {
                const draftResults = await Promise.all(
                    selectedInstances.map(async (instanceId) => {
                        try {
                            const response = await getTypeInstanceById(client, type, instanceId, { db_env: 'drafts' });
                            const latestInstance = response.data;
                            const formMetaData = { ...latestInstance.j_meta };
                            formMetaData.isActive = isActive;
                            formMetaData.active_start_time = startTime || '';
                            formMetaData.active_end_time = endTime || '';
                            const finalBody = {
                                [systemProperties.J_JSON]: latestInstance.j_json,
                                [systemProperties.J_META]: formMetaData
                            };
                            const result = await updateTypeInstance(client, type, instanceId, finalBody);
                            if (result && result.status === 200) return { success: true };
                            return { success: false, error: `Draft update failed for instance ${instanceId}` };
                        } catch (error) {
                            return { success: false, error: `Draft update failed for instance ${instanceId}: ${error.message}` };
                        }
                    })
                );
                draftResults.forEach((r) => {
                    if (r.success) {
                        successCount += 1;
                    } else {
                        failedCount += 1;
                    }
                });
            } else {
                const publishedResults = await Promise.all(
                    selectedInstances.map(async (instanceId) => {
                        try {
                            const originalDraftResponse = await getTypeInstanceById(client, type, instanceId, { db_env: 'drafts' });
                            const originalDraftVersion = originalDraftResponse.data;
                            let publishedVersion;
                            try {
                                const publishedResponse = await getTypeInstanceById(client, type, instanceId, { db_env: 'published' });
                                publishedVersion = publishedResponse.data;
                            } catch (error) {
                                if (error.response && error.response.status === 404) {
                                    return { success: false, error: `No published version found for instance ${instanceId}` };
                                }
                                throw error;
                            }
                            const formMetaData = { ...publishedVersion.j_meta };
                            formMetaData.isActive = isActive;
                            formMetaData.active_start_time = startTime || '';
                            formMetaData.active_end_time = endTime || '';
                            const finalBody = {
                                [systemProperties.J_JSON]: publishedVersion.j_json,
                                [systemProperties.J_META]: formMetaData
                            };
                            const draftUpdateResult = await updateTypeInstance(client, type, instanceId, finalBody);
                            if (!draftUpdateResult || draftUpdateResult.status !== 200) {
                                throw new Error('Failed to update draft with published version');
                            }
                            const publishResult = await publishTypeInstance(client, type, instanceId);
                            if (!publishResult || publishResult.status !== 200) {
                                throw new Error('Failed to publish modified version');
                            }
                            originalDraftVersion.j_version += 1;
                            const originalFinalBody = {
                                [systemProperties.J_JSON]: originalDraftVersion.j_json,
                                [systemProperties.J_META]: originalDraftVersion.j_meta
                            };
                            const restoreResult = await updateTypeInstance(client, type, instanceId, originalFinalBody);
                            if (!restoreResult || restoreResult.status !== 200) {
                                // Non-fatal: keep going
                                // eslint-disable-next-line no-console
                                console.warn(
                                    `Failed to restore original draft for instance ${instanceId}, but published version was updated successfully`
                                );
                            }
                            return { success: true };
                        } catch (error) {
                            return { success: false, error: `Published update failed for instance ${instanceId}: ${error.message}` };
                        }
                    })
                );
                publishedResults.forEach((r) => {
                    if (r.success) {
                        successCount += 1;
                    } else {
                        failedCount += 1;
                    }
                });
            }

            if (successCount > 0) {
                const action = getIsActive() ? 'activated' : 'deactivated';
                const versionText = getUpdateMode() === 'draft' ? 'draft' : 'published';
                let message = `${successCount} ${versionText} instances ${action}`;
                if (failedCount > 0) message += ` • ${failedCount} failed`;
                enqueueSnackbar(message, { variant: failedCount === 0 ? 'success' : 'warning' });
                refreshInstanceList();
                setSelectedInstances([]);
                if (closeBulkActivationDialog) closeBulkActivationDialog();
            } else {
                throw new Error(`No instances were successfully ${getIsActive() ? 'activated' : 'deactivated'}`);
            }
        } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Bulk activation/deactivation error:', error);
            const errorMessage = `Error ${
                getIsActive() ? 'activating' : 'deactivating'
            } instances Please make Sure all instances were Published `;
            enqueueSnackbar(errorMessage, { variant: 'error' });
        } finally {
            setBulkActionLoading(false);
        }
    };

    return { handleBulkDelete, handleBulkPublish, handleBulkActivationDeactivation };
};

export default createBulkHandlers;
