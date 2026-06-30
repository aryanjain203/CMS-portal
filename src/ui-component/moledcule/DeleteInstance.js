import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import { useParams, useNavigate } from 'react-router-dom';

import AlertDialog from 'views/common/AlertDialog';
import { hasDeletePermission } from 'utils/common';
import { deleteTypeInstance } from 'network/lib/typeInstance';
import IconWithTooltip from './IconWithTooltip';

const DeleteInstance = () => {
    const params = useParams();
    const navigate = useNavigate();
    const { client, type, id } = params;
    const { enqueueSnackbar } = useSnackbar();
    const userData = useSelector((state) => state.user);
    const [open, setOpen] = useState(false);
    const handleClose = () => {
        setOpen(false);
    };

    if (!hasDeletePermission(userData, client, type)) {
        return null;
    }
    const removeTypeInstance = () => {
        deleteTypeInstance(client, type, id)
            .then((res) => {
                const { data } = res;
                if (data.deletedCount) {
                    navigate(`/${client}/${type}`);
                }
                const toastMessage = 'Instance deleted successfully';
                enqueueSnackbar(toastMessage, {
                    variant: 'success'
                });
            })
            .catch((e) => {
                const { response: { data = {} } = {} } = e || {};
                enqueueSnackbar(`Error in deleting Instance :  ${data.message}`, {
                    variant: 'error'
                });
            });
    };

    const performOperationAndCloseDialog = () => {
        removeTypeInstance();
        handleClose();
    };

    return (
        <>
            <IconWithTooltip setOpen={setOpen} iconName="delete" TooltipMessage="Delete instance" />

            {open && (
                <AlertDialog
                    dialogStatus={open}
                    title="Are you sure ?"
                    description="It will delete instance permanetly, and not able to recover"
                    handleClickDisagree={handleClose}
                    handleClickAgree={performOperationAndCloseDialog}
                />
            )}
        </>
    );
};

export default DeleteInstance;
