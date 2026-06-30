import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import { useContext, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import AlertDialog from 'views/common/AlertDialog';
import { isRootOrClientAdmin } from 'utils/common';
import { updateTypeInstance } from 'network/lib/typeInstance';
import { RightSidebarContext } from 'ui-component/atoms/context';
import IconWithTooltip from './IconWithTooltip';

const ArchieveInstance = () => {
    const params = useParams();
    const navigate = useNavigate();
    const { client, type, id } = params;
    const { enqueueSnackbar } = useSnackbar();
    const userData = useSelector((state) => state.user);
    const rootInstanceContext = useContext(RightSidebarContext);

    const { typeInstanceData = {} } = rootInstanceContext || {};
    const isArchived = typeInstanceData.j_archived === 'true';
    const showArchieveButton = isRootOrClientAdmin(userData, client);

    const [open, setOpen] = useState(false);
    const handleClose = () => {
        setOpen(false);
    };

    if (!showArchieveButton) {
        return null;
    }
    const archivedOrUnarchivedTypeInstance = () => {
        if (typeInstanceData) {
            const archivedState = typeInstanceData.j_archived && typeInstanceData.j_archived === 'true' ? 'false' : 'true';
            const finalBody = { j_archived: archivedState };
            try {
                updateTypeInstance(client, type, id, finalBody).then(() => {
                    navigate(`/${client}/${type}`);
                    const toastMessage = archivedState === 'true' ? 'Instance archived successfully' : 'Instance unarchived successfully';
                    enqueueSnackbar(toastMessage, {
                        variant: 'success'
                    });
                });
            } catch (err) {
                const { response: { data = {} } = {} } = err || {};
                enqueueSnackbar(`Error in Submiting Instance Data:  ${data.message}`, {
                    variant: 'error'
                });
            }
        }
    };

    const performOperationAndCloseDialog = () => {
        archivedOrUnarchivedTypeInstance();
        handleClose();
    };

    return (
        <>
            <IconWithTooltip
                setOpen={setOpen}
                iconName={isArchived ? 'unarchieve' : 'archieve'}
                TooltipMessage={isArchived ? 'Unarchive Instance' : 'Archive instance'}
            />

            {open && (
                <AlertDialog
                    dialogStatus={open}
                    title="Are you sure ?"
                    description={isArchived ? 'It will restore the instance from archived' : 'It will move instance to archived'}
                    handleClickDisagree={handleClose}
                    handleClickAgree={performOperationAndCloseDialog}
                />
            )}
        </>
    );
};

export default ArchieveInstance;
