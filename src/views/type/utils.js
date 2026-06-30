// Shared utilities and constants for Type views

// Filter operators used across filter UIs
export const filterOperators = [
    { value: 'contains', label: 'Contains' },
    { value: 'equals', label: 'Equals' },
    { value: 'starts_with', label: 'Starts with' },
    { value: 'ends_with', label: 'Ends with' },
    { value: 'is_empty', label: 'Is empty' },
    { value: 'is_not_empty', label: 'Is not empty' },
    { value: 'is_any_of', label: 'Is any of' }
];

// Build dotted path from hierarchical selector levels
export const buildPropertyPath = (propertyLevels = []) => propertyLevels.filter((level) => level).join('.');

// Safe nested property getter supporting array notation like "items[0].name"
export const getNestedPropertyValue = (obj, path) => {
    if (!obj || !path) return '';
    const normalizedPath = path.replace(/\[(\d+)\]/g, '.$1');
    const keys = normalizedPath.split('.');
    const result =
        keys.reduce((current, key) => {
            if (current === null || current === undefined) return '';
            return current[key];
        }, obj) || '';
    return result;
};

// Apply a single instance field filter (mirrors InstanceDataGrid row building)
export const applyInstanceFilter = (field, operator, value, instance) => {
    if (!field || !instance) return true;
    const fieldValue = instance.j_filterInfo?.[field] ?? instance.j_meta?.[field] ?? instance[field];
    const stringFieldValue = String(fieldValue || '').toLowerCase();
    const stringValue = String(value || '').toLowerCase();
    switch (operator) {
        case 'contains':
            return stringFieldValue.includes(stringValue);
        case 'equals':
            return stringFieldValue === stringValue;
        case 'starts_with':
            return stringFieldValue.startsWith(stringValue);
        case 'ends_with':
            return stringFieldValue.endsWith(stringValue);
        case 'is_empty':
            return !fieldValue || fieldValue === '';
        case 'is_not_empty':
            return !!fieldValue && fieldValue !== '';
        case 'is_any_of': {
            const values = stringValue.split(',').map((v) => v.trim());
            return values.some((v) => stringFieldValue.includes(v));
        }
        default:
            return true;
    }
};

// Recursively parse JSON schema to a flat list of properties for property search
export const parseSchemaProperties = (schema, prefix = '') => {
    const properties = [];
    if (!schema || !schema.properties) return properties;
    Object.keys(schema.properties).forEach((key) => {
        const property = schema.properties[key];
        const fullPath = prefix ? `${prefix}.${key}` : key;
        const displayName = prefix ? `${prefix.replaceAll('.', ' → ')} → ${key}` : key;
        properties.push({ path: fullPath, displayName, type: property.type || 'string', isNested: !!prefix });
        if (property.type === 'object' && property.properties) {
            const nestedProperties = parseSchemaProperties(property, fullPath);
            properties.push(...nestedProperties);
        }
        if (property.type === 'array' && property.items && property.items.type === 'object' && property.items.properties) {
            const arrayItemProperties = parseSchemaProperties(property.items, `${fullPath}[0]`);
            properties.push(...arrayItemProperties);
        }
    });
    return properties;
};
