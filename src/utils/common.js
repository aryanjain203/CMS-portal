import _forOwn from 'lodash.forown';
import _isArray from 'lodash.isarray';
import _isObject from 'lodash.isobject';
import { systemProperties } from 'utils/constants';

// eslint-disable-next-line import/prefer-default-export
export const deepTraverseObject = async (obj, options = {}, path = '') => {
    await _forOwn(obj, async (val, key) => {
        // eslint-disable-next-line no-param-reassign
        const newPath = `${path ? `${path}.` : ''}${key}`;
        // to handle particular keys in object
        if (
            ((_isArray(options.matchKey) && options.matchKey.indexOf(key) !== -1) ||
                options.matchKey === key ||
                (options.matchKeyRegex && options.matchKeyRegex.test(key))) &&
            typeof options.matchCB === 'function'
        ) {
            await options.matchCB(obj, key, newPath);
        }
        // to handle particular values in object
        else if (
            val &&
            ((_isArray(options.matchValue) && options.matchValue.indexOf(val) !== -1) || options.matchValue === val) &&
            typeof options.matchCB === 'function'
        ) {
            await options.matchCB(obj, key, newPath);
        } else if (_isArray(val)) {
            // to handle arrays
            if (options.matchValueType === 'array' && typeof options.matchCB === 'function') {
                await options.matchCB(obj, key, newPath);
            } else {
                val.forEach(async (el) => {
                    await deepTraverseObject(el, options, newPath);
                });
            }
        } else if (_isObject(val)) {
            // to handle object
            if (options.matchValueType === 'object' && typeof options.matchCB === 'function') {
                await options.matchCB(obj, key, newPath);
            } else {
                await deepTraverseObject(val, options, newPath);
            }
        } else {
            // do something with leaf node
        }
    });
};

const getSchemaBranches = (schemaNode) => {
    if (!schemaNode) return [];
    return schemaNode.oneOf || schemaNode.anyOf || schemaNode.allOf || [];
};

export const getSchemaNodeByPath = (schema = {}, path = '') => {
    if (!schema || !path) return null;
    const segments = path.split('.').filter(Boolean);

    const findChild = (node, segment) => {
        if (!node) return null;
        if (node.properties && node.properties[segment] !== undefined) {
            return node.properties[segment];
        }
        if (node.type === 'array' && node.items) {
            const child = findChild(node.items, segment);
            if (child) return child;
        }
        const branches = getSchemaBranches(node);
        for (const branch of branches) {
            const child = findChild(branch, segment);
            if (child) return child;
        }
        return null;
    };

    let currentNode = schema;
    for (const segment of segments) {
        currentNode = findChild(currentNode, segment);
        if (!currentNode) return null;
    }
    return currentNode || null;
};

const getNestedUISchemaConfig = (schemaNode = {}, parentKey = '', key = '') => {
    const { properties, additionalProperties } = schemaNode || {};
    const hasObjectAdditionalProperties =
        Boolean(additionalProperties) &&
        typeof additionalProperties === 'object' &&
        Boolean(additionalProperties.properties) &&
        !_isArray(additionalProperties);
    const propertiesToUse = hasObjectAdditionalProperties ? additionalProperties.properties : properties;
    let path = `${parentKey ? `${parentKey}.` : ''}${key}`;
    if (hasObjectAdditionalProperties) {
        path = `${path}.additionalProperties`;
    }
    return {
        propertiesToUse,
        path,
        hasObjectAdditionalProperties
    };
};

export const getUISchema = (schema = {}, isParentArray = false, parentKey = '') => {
    const UISchema = {};
    const keys = Object.keys(schema);
    keys.forEach((key) => {
        if (key === 'j_overrides') {
            UISchema.j_overrides = {
                'ui:field': 'j_override_widget'
            };
        } else if (
            schema[key] &&
            schema[key].type === 'array' &&
            schema[key].items &&
            schema[key].items.type === 'object' &&
            (schema[key].items.properties || getSchemaBranches(schema[key].items).length > 0)
        ) {
            const { propertiesToUse, path, hasObjectAdditionalProperties } = getNestedUISchemaConfig(schema[key].items, parentKey, key);
            let result = getUISchema(propertiesToUse, true, path);
            getSchemaBranches(schema[key].items).forEach((branch) => {
                if (branch && branch.properties) {
                    result = { ...result, ...getUISchema(branch.properties, true, path) };
                }
            });
            UISchema[key] = {
                items: hasObjectAdditionalProperties ? { additionalProperties: result } : result
            };
        } else if (key === 'j_ref') {
            UISchema.j_ref = {
                'ui:field': isParentArray ? 'j_array_ref_widget' : 'j_ref_widget',
                path: parentKey
            };
        } else if (schema[key] && schema[key].type === 'boolean' && key !== 'isActive') {
            UISchema[key] = {
                'ui:field': 'j_boolean_widget'
            };
        } else if (schema[key] && schema[key].j_type && schema[key].j_type === 'html') {
            UISchema[key] = {
                'ui:field': 'j_html_widget'
            };
        } else if (schema[key] && schema[key].j_type && schema[key].j_type === 'custom_additional_property') {
            UISchema[key] = {
                'ui:field': 'j_custom_additional_property_field'
            };
        } else if (schema[key] && schema[key].j_type && schema[key].j_type === 'denmark_image') {
            UISchema[key] = {
                'ui:field': 'j_image_upload_field'
            };
        } else if (schema[key] && schema[key].j_type && schema[key].j_type === 'hidden') {
            UISchema[key] = {
                'ui:field': 'j_hidden_widget'
            };
        } else if (schema[key] && schema[key].j_type && schema[key].j_type === 'password') {
            UISchema[key] = {
                'ui:field': 'j_password_widget'
            };
        } else if (schema[key] && schema[key].j_auto_generated) {
            UISchema[key] = {
                'ui:field': 'j_auto_generated_widget'
            };
        } else {
            const { propertiesToUse, path, hasObjectAdditionalProperties } = getNestedUISchemaConfig(schema[key], parentKey, key);
            let result = getUISchema(propertiesToUse, false, path);
            getSchemaBranches(schema[key]).forEach((branch) => {
                if (branch && branch.properties) {
                    result = { ...result, ...getUISchema(branch.properties, false, path) };
                }
            });
            UISchema[key] = hasObjectAdditionalProperties ? { additionalProperties: result } : result;
        }
    });
    return UISchema;
};

export const getClientDisplayName = (clientKey, clients) => {
    if (
        clients[clientKey] &&
        clients[clientKey].details &&
        clients[clientKey].details[systemProperties.J_META] &&
        clients[clientKey].details[systemProperties.J_META].displayName
    ) {
        return clients[clientKey].details[systemProperties.J_META].displayName;
    }
    return clientKey.replace('_', ' ');
};

export const isRootAndClientAdmin = (userData, client) => {
    const clientData = userData.clients[client];
    if (clientData && clientData.admin && userData.admin) {
        return true;
    }
    return false;
};

export const isRootOrClientAdmin = (userData, client) => {
    const clientData = userData.clients[client];
    if ((clientData && clientData.admin) || userData.admin) {
        return true;
    }
    return false;
};
export const hasDeletePermission = (userData, client, type) => {
    if (isRootAndClientAdmin(userData, client)) {
        return true;
    }
    const { clients: { [client]: currentClient = {} } = {} } = userData || {};
    const { permissions: { types: { delete: allowedTypes = [] } = {} } = {} } = currentClient;
    return allowedTypes.includes(type) || allowedTypes.includes('all');
};
export const hasBulkCreatePermission = (userData, client, type) => {
    if (isRootAndClientAdmin(userData, client)) {
        return true;
    }
    const { clients: { [client]: currentClient = {} } = {} } = userData || {};
    const { permissions: { types: { bulkCreate: allowedTypes = [] } = {} } = {} } = currentClient;
    return allowedTypes.includes(type) || allowedTypes.includes('all');
};

export const deleteCookie = async (key) => {
    document.cookie = `${key}=;expires=Thu, 01 Jan 1970 00:00:01 GMT;`;
};

export const parseVersionList = (updatedBy, updatedAt) =>
    `${updatedBy ? `${updatedBy}:` : ''}${new Date(updatedAt).toLocaleDateString()}:${new Date(updatedAt).toLocaleTimeString()}`;

export const formatTypeInstanceVersionLabel = (version = {}, index = 0) => {
    const { j_updatedAt: updatedAt, j_updatedBy: updatedBy } = version;
    const versionTitle = parseVersionList(updatedBy, updatedAt);
    return index === 0 ? `(latest):${versionTitle}` : versionTitle;
};

export const truncateString = (str, num) => (str.length > num ? `${str.slice(0, num)}...` : str);

export const pruneSchema = (schema, json) => {
    if (schema.type === 'object' && schema.properties) {
        const prunedProperties = {};

        const keys = Object.keys(schema.properties);
        keys.forEach((key) => {
            if (json && Object.prototype.hasOwnProperty.call(json, key)) {
                prunedProperties[key] = pruneSchema(schema.properties[key], json[key]);
            }
        });

        return {
            ...schema,
            properties: prunedProperties
        };
    }
    if (schema.type === 'array' && Array.isArray(json)) {
        if (json && json.length > 0) {
            return {
                ...schema,
                items: pruneSchema(schema.items, json[0])
            };
        }
        return schema;
    }
    return schema;
};

export const cleanEmptyData = (data) => {
    // 1. Return primitives (string, number, boolean) and null as is
    if (data === null || typeof data !== 'object') {
        return data;
    }

    // 2. Handle Arrays
    if (Array.isArray(data)) {
        const cleanedArray = data
            .map(cleanEmptyData) // Recursively clean items
            .filter((item) => item !== undefined); // Remove undefined items

        // If array is empty, return undefined (so it is removed from parent)
        return cleanedArray.length > 0 ? cleanedArray : undefined;
    }

    // 3. Handle Objects
    const newObj = {};
    Object.keys(data).forEach((key) => {
        const cleanedValue = cleanEmptyData(data[key]);
        // Only add key back if the value is not undefined
        if (cleanedValue !== undefined) {
            newObj[key] = cleanedValue;
        }
    });

    return Object.keys(newObj).length > 0 ? newObj : undefined;
};

export const pickRelevantData = (obj) => ({
    j_json: cleanEmptyData((obj || {})[systemProperties.J_JSON] || {}),
    j_meta: cleanEmptyData((obj || {})[systemProperties.J_META] || {})
});

const FILTER_METADATA_KEYS = [
    'instance',
    'j_filterInstanceHash',
    'j_version',
    'j_createdBy',
    'j_updatedBy',
    'updatedAt',
    'createdAt',
    'j_updatedAt',
    'j_createdAt'
];

export const pickFilterData = (obj) => {
    const filtered = Object.fromEntries(Object.entries(obj || {}).filter(([key]) => !FILTER_METADATA_KEYS.includes(key)));
    return cleanEmptyData(filtered);
};

export const handlingForFailedPromises = (promiseArray) => promiseArray.map((p) => p.catch((error) => null));

export const getFilterInstanceHash = (filterKeys = [], formData) => {
    const hasArr = [];
    filterKeys.forEach((key) => {
        if (formData[key] && key !== 'instance' && key !== 'j_filterInstanceHash') {
            hasArr.push(formData[key]);
        }
    });
    return hasArr.sort().join(':');
};
