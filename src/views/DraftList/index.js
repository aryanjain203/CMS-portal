import { useState, useEffect } from 'react';
import { PropTypes } from 'prop-types';
import { getTypeInstanceByFilters, publishTypeInstance, bulkPublishTypeInstance } from 'network/lib/typeInstance';
import { useParams } from 'react-router';
import { useSnackbar } from 'notistack';
import DraftTable from './DraftTable';
import CustomLoader from 'views/common/CustomLoader';

const DraftList = ({ treeData }) => {
    const params = useParams();
    const { enqueueSnackbar } = useSnackbar();

    const [draftsListData, setDraftsListData] = useState([]);
    const [loading, setLoading] = useState(false);

    const { client, type } = params;

    const getDraftListData = () => {
        setLoading(true);
        getTypeInstanceByFilters(client, 'draft')
            .then((response) => {
                setLoading(false);
                const instancesData = response.data;
                setDraftsListData(instancesData);
            })
            .catch((err) => {
                setLoading(false);
                const { data = {} } = err.response;
                enqueueSnackbar(`Error while getting draft : ${data.message}`, {
                    variant: 'error'
                });
            });
    };

    useEffect(() => {
        getDraftListData();
    }, [client, type]);

    const handlePublish = ({ type, id }) => {
        setLoading(true);
        publishTypeInstance(client, type, id)
            .then((response) => {
                setLoading(true);
                enqueueSnackbar('Instance published successfully', {
                    variant: 'success'
                });
                getDraftListData();
            })
            .catch((err) => {
                setLoading(false);
                const { data = {} } = err.response;
                enqueueSnackbar(`Error while publishing instance ${data.message ? `: ${data.message}` : ''}`, {
                    variant: 'error'
                });
            });
    };

    const handleBulkPublish = (selectedItems) => {
        setLoading(true);
        bulkPublishTypeInstance(client, type, selectedItems)
            .then((response) => {
                setLoading(false);
                enqueueSnackbar('Instances published successfully', {
                    variant: 'success'
                });
                setDraftsListData([]);
                getDraftListData();
            })
            .catch((err) => {
                setLoading(false);
                const { data = {} } = err.response;
                enqueueSnackbar(`Error while publishing instances ${data.message ? `: ${data.message}` : ''}`, {
                    variant: 'error'
                });
            });
    };

    const handleOpenInNewTab = (itemType, itemId) => {
        window.open(`/${client}/${itemType}/${itemId}`, '_blank');
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 90px)' }}>
            {loading && <CustomLoader message="Loading" />}
            <DraftTable
                tableData={draftsListData}
                handlePublish={handlePublish}
                handleBulkPublish={handleBulkPublish}
                handleOpenInNewTab={handleOpenInNewTab}
            />
        </div>
    );
};

DraftList.propTypes = {
    treeData: PropTypes.object
};

export default DraftList;
