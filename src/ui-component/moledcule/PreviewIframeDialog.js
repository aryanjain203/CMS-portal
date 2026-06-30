import { Fab, IconButton, Tooltip } from '@mui/material';
import { useContext, useState } from 'react';
import Backdrop from '@mui/material/Backdrop';
import { RightSidebarContext } from 'ui-component/atoms/context';
import OpenWithIcon from '@mui/icons-material/OpenWith';
import { createPortal } from 'react-dom';
import { useParams } from 'react-router-dom';

const PreviewIframeDialog = () => {
    const rootInstanceContext = useContext(RightSidebarContext);
    const params = useParams();
    const { client, type, id } = params;
    const { typeSchema: { j_meta: schemaJMeta = {} } = {}, typeInstanceData: { j_meta: instanceJMeta = {} } = {} } =
        rootInstanceContext || {};
    const activateIframePreview = instanceJMeta.activateIframePreview || schemaJMeta.activateIframePreview;
    const previewURL = instanceJMeta.previewURL || schemaJMeta.previewURL;
    const dataSourceURL = instanceJMeta.dataSourceURL || schemaJMeta.dataSourceURL;
    const showOpenButton = activateIframePreview && previewURL;
    const feedURL = `https://jarvis.indiatimes.com/v1/feeds/${client}/${type}/${id}`;

    const [open, setOpen] = useState(false);
    const handleClose = () => {
        setOpen(false);
    };
    const handleOpen = () => {
        setOpen(true);
    };
    if (!showOpenButton) {
        return null;
    }

    const getFinalIframeURL = () => {
        const url = new URL(previewURL);
        url.searchParams.append('dataURL', encodeURIComponent(dataSourceURL || feedURL));
        return url.href;
    };

    return (
        <>
            <Tooltip title="Open preview Iframe">
                <Fab
                    component="div"
                    onClick={handleOpen}
                    size="medium"
                    variant="circular"
                    color="secondary"
                    sx={{
                        marginBottom: '24px',
                        background: '#4055F5',
                        '&:hover': {
                            background: '#4055F5'
                        }
                    }}
                >
                    <IconButton size="large" disableRipple>
                        <OpenWithIcon sx={{ color: '#fff' }} />
                    </IconButton>
                </Fab>
            </Tooltip>

            {open &&
                createPortal(
                    <Backdrop sx={(theme) => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1 })} open={open} onClick={handleClose}>
                        <iframe
                            style={{ width: '90%', height: '90%', backgroundColor: 'white' }}
                            title="instance preview ifreame"
                            src={getFinalIframeURL()}
                        />
                    </Backdrop>,
                    document.body
                )}
        </>
    );
};

export default PreviewIframeDialog;
