export const uiFilterSchema = {
    instance: {
        'ui:disabled': 'true'
    },
    j_filterInstanceHash: {
        'ui:widget': 'hidden'
    }
};

export const instanceBobyUiSchema = {
    j_ref: {
        'ui:disabled': true
    }
};

export const defaultInstanceMetaUiSchema = {
    active_start_time: {
        'ui:widget': 'hidden'
    },
    active_end_time: {
        'ui:widget': 'hidden'
    },
    isActive: {
        'ui:widget': 'hidden'
    },
    'ui:submitButtonOptions': {
        norender: true
    }
};

export const getInstanceMetaUiSchema = (role, jmetaSchema) => {
    if (role !== 'isEditor') {
        return defaultInstanceMetaUiSchema;
    }

    const editorMetaUiSchema = {
        'ui:submitButtonOptions': {
            norender: true
        }
    };
    const metaProperties = jmetaSchema?.properties || {};

    Object.keys(metaProperties).forEach((key) => {
        editorMetaUiSchema[key] = {
            'ui:widget': 'hidden'
        };
    });

    editorMetaUiSchema.displayName = {
        'ui:widget': 'text'
    };
    editorMetaUiSchema.description = {
        'ui:widget': 'text'
    };

    return editorMetaUiSchema;
};
