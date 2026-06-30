import PropTypes from 'prop-types';
import { useContext } from 'react';
import Backdrop from '@mui/material/Backdrop';
import { RightSidebarContext } from 'ui-component/atoms/context';
import { createPortal } from 'react-dom';
import ReactDiffViewer from 'react-diff-viewer';
// Custom styles for ReactDiffViewer
const customStyles = {
    diffContainer: {
        // Set a fixed height if needed
        // height: '500px',
    },
    diffViewer: {
        display: 'flex',
        flexDirection: 'row'
    },
    line: { marginLeft: 0, marginRight: '50%' },
    contentText: {
        width: '500px',
        whiteSpace: 'pre-wrap'
    }
};
const SimpleInstanceDiffChecker = ({ open, setOpen }) => {
    const rightSidebarContext = useContext(RightSidebarContext);
    const { draftVersionList = [], publishedVersionList = [] } = rightSidebarContext;
    if (draftVersionList.length < 1 && publishedVersionList.length < 1) {
        return null;
    }
    const removeOtherFields = (data) => {
        const { j_json: jsonData = {}, j_meta: instanceMeta = {} } = data;
        return { j_meta: instanceMeta, j_json: jsonData };
    };
    const latestDraft = draftVersionList[0] || {};
    const latestPublished = publishedVersionList[0] || {};
    const handleKeyDown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            setOpen(false);
        }
    };
    return createPortal(
        <Backdrop sx={(theme) => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1 })} open={open} onClick={() => {}}>
            <div
                className="diff_container"
                style={{
                    width: '90%',
                    height: '90%',
                    backgroundColor: '#f0f0fa',
                    padding: '32px',
                    position: 'relative',
                    borderRadius: '8px'
                }}
            >
                <span
                    className="close_diff_dialog"
                    onClick={() => setOpen(false)}
                    onKeyDown={handleKeyDown}
                    role="button"
                    tabIndex={0}
                    style={{
                        position: 'absolute',
                        right: '16px',
                        zIndex: 9999,
                        color: 'black',
                        top: '16px',
                        cursor: 'pointer',
                        fontWeight: 600
                    }}
                >
                    Close(X)
                </span>
                <h4 style={{ color: 'black', textAlign: 'center', marginBottom: '20px' }}>Compare Latest Versions</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <div style={{ color: 'black' }}>
                        <strong>Draft Version:</strong>{' '}
                        {latestDraft.j_updatedBy ? `Updated by ${latestDraft.j_updatedBy}` : 'No draft version'}
                    </div>
                    <div style={{ color: 'black' }}>
                        <strong>Published Version:</strong>{' '}
                        {latestPublished.j_updatedBy ? `Updated by ${latestPublished.j_updatedBy}` : 'No published version'}
                    </div>
                </div>
                <div style={{ height: '85%', overflow: 'auto' }}>
                    <ReactDiffViewer
                        oldValue={JSON.stringify(removeOtherFields(latestDraft), null, 2)}
                        newValue={JSON.stringify(removeOtherFields(latestPublished), null, 2)}
                        styles={customStyles}
                        leftTitle="Draft Version"
                        rightTitle="Published Version"
                    />
                </div>
            </div>
        </Backdrop>,
        document.body
    );
};
SimpleInstanceDiffChecker.propTypes = {
    open: PropTypes.bool.isRequired,
    setOpen: PropTypes.func.isRequired
};
export default SimpleInstanceDiffChecker;
