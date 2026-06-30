import { useState } from 'react';
import PropTypes from 'prop-types';

import AceEditor from 'react-ace';
import 'ace-builds/src-noconflict/mode-json';
import 'ace-builds/src-noconflict/theme-terminal';
import 'ace-builds/webpack-resolver';

const JsonEditorForm = ({ finalTypeInstanceFormData = {}, hasDraftInstance, viewOnly, onSubmit }) => {
    const [formData, setFormData] = useState(finalTypeInstanceFormData);

    const publishInstance = () => {
        const e = {
            nativeEvent: {
                submitter: {
                    name: 'saveAsPublish'
                }
            }
        };
        onSubmit(null, e);
    };

    const onChangeTypeInstance = (ev, editor) => {
        if (editor.getSession().getAnnotations().length === 0) {
            setFormData(JSON.parse(editor.getValue()));
        }
    };

    const onSaveAsDraft = () => {
        const jMeta = formData.j_meta;
        const finalFormData = { ...formData };
        delete finalFormData.j_meta;
        onSubmit({ formData: finalFormData }, {}, jMeta);
    };

    return (
        <div style={{ marginTop: '3rem', width: '100%' }}>
            <AceEditor
                placeholder="Type Instance"
                mode="json"
                theme="terminal"
                name="typeInstance"
                width="100%"
                readOnly={viewOnly}
                value={JSON.stringify(formData, null, '\t')}
                onBlur={onChangeTypeInstance}
            />
            <div className="footerBottom">
                <div className="button_container">
                    <button onClick={onSaveAsDraft} name="saveAsDraft" type="button" className="btn button1">
                        Save as Draft
                    </button>
                    <button
                        onClick={publishInstance}
                        disabled={!hasDraftInstance}
                        name="saveAsPublish"
                        type="button"
                        className="btn button2"
                    >
                        publish
                    </button>
                </div>
            </div>
        </div>
    );
};

JsonEditorForm.propTypes = {
    finalTypeInstanceFormData: PropTypes.shape({}),
    hasDraftInstance: PropTypes.bool,
    onSubmit: PropTypes.func
};
JsonEditorForm.defaultProps = {
    finalTypeInstanceFormData: {},
    hasDraftInstance: false,
    onSubmit: () => {}
};
export default JsonEditorForm;
