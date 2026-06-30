import { useState, useMemo, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import axios from 'axios';
import {
    Autocomplete,
    Box,
    Button,
    Chip,
    FormControlLabel,
    IconButton,
    ListSubheader,
    MenuItem,
    Paper,
    Stack,
    Switch,
    TextField,
    Tooltip,
    Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

import { JARVIS_SERVER_URL } from 'utils/constants';
import { getTypeSchema } from 'network/lib/type';

const PRIMITIVE_TYPES = ['string', 'number', 'integer', 'boolean'];
const NUMERIC_TYPES = ['number', 'integer'];

// References to an already-created schema use this property type.
const TYPE_REF = 'j_type_ref';

// Reference types that should always be offered even if the backend mapping list is empty,
// labelled the way users refer to them. Their schemas are still fetched from core.
const KNOWN_REFERENCE_TYPES = [
    { value: 'j_ref', label: 'Jarvis Reference' },
    { value: 'j_data_external', label: 'External API Call' }
];

// A blank property row carrying every field the editor can configure.
const emptyRow = (idOffset = 0) => ({
    id: Date.now() + idOffset,
    key: '',
    type: 'string',
    required: false,
    enumValues: [],
    minimum: '',
    maximum: '',
    additionalProperties: false,
    refClient: '',
    refTypeId: '',
    nestedProperties: [],
    isExpanded: false
});

// Reset all type-specific config so switching a property's type never leaves stale schema
// (e.g. dropping nested object properties when a key changes from object to string).
const resetTypeConfig = (prop, newType) => {
    const next = {
        ...prop,
        type: newType,
        enumValues: [],
        minimum: '',
        maximum: '',
        additionalProperties: false,
        refClient: '',
        refTypeId: '',
        nestedProperties: [],
        isExpanded: false
    };
    if (newType === 'object') {
        next.nestedProperties = [emptyRow()];
        next.isExpanded = true;
    }
    return next;
};

// Recursive PropertyRow component extracted outside to prevent re-creation on each render
const PropertyRow = ({
    prop,
    path,
    level = 0,
    canRemove = true,
    dynamicTypes = {},
    referenceClients = [],
    onFieldChange,
    onTypeChange,
    onRemove,
    onToggleExpanded,
    onAddNested
}) => {
    const isObject = prop.type === 'object';
    const isNumeric = NUMERIC_TYPES.includes(prop.type);
    const isString = prop.type === 'string';
    const isTypeRef = prop.type === TYPE_REF;
    const isDynamicRef = Object.values(dynamicTypes).includes(prop.type);
    const dynamicRefLabel = Object.keys(dynamicTypes).find((label) => dynamicTypes[label] === prop.type);
    const clientTypes = referenceClients.find((c) => c.value === prop.refClient)?.types || [];

    const handleClientChange = (e) => {
        // Switching client invalidates the previously chosen type/j_id.
        onFieldChange(path, 'refClient', e.target.value);
        onFieldChange(path, 'refTypeId', '');
    };

    const typeOptions = [
        <MenuItem key="string" value="string">
            String
        </MenuItem>,
        <MenuItem key="number" value="number">
            Number
        </MenuItem>,
        <MenuItem key="integer" value="integer">
            Integer
        </MenuItem>,
        <MenuItem key="boolean" value="boolean">
            Boolean
        </MenuItem>,
        <MenuItem key="object" value="object">
            Object
        </MenuItem>
    ];
    const hasReferences = Object.keys(dynamicTypes).length > 0 || referenceClients.length > 0;
    if (hasReferences) {
        typeOptions.push(<ListSubheader key="references-header">References</ListSubheader>);
        Object.entries(dynamicTypes).forEach(([displayName, typeValue]) => {
            typeOptions.push(
                <MenuItem key={typeValue} value={typeValue}>
                    {displayName}
                </MenuItem>
            );
        });
        if (referenceClients.length > 0) {
            typeOptions.push(
                <MenuItem key={TYPE_REF} value={TYPE_REF}>
                    Existing Schema
                </MenuItem>
            );
        }
    }

    const enumField = (
        <Autocomplete
            multiple
            freeSolo
            size="small"
            options={[]}
            value={prop.enumValues || []}
            onChange={(e, value) => onFieldChange(path, 'enumValues', value)}
            renderTags={(value, getTagProps) =>
                value.map((option, index) => <Chip size="small" label={option} {...getTagProps({ index })} />)
            }
            renderInput={(params) => <TextField {...params} label="Allowed values (enum)" placeholder="Type a value, press Enter" />}
            sx={{ flex: 1, minWidth: 200 }}
        />
    );

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 1.5,
                mb: 1.5,
                borderRadius: 2,
                borderColor: 'divider',
                bgcolor: level % 2 === 1 ? 'action.hover' : 'background.paper'
            }}
        >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                <TextField
                    size="small"
                    label="Property name"
                    placeholder="e.g. title"
                    value={prop.key}
                    onChange={(e) => onFieldChange(path, 'key', e.target.value)}
                    fullWidth
                />
                <TextField
                    size="small"
                    select
                    label="Type"
                    value={prop.type}
                    onChange={(e) => onTypeChange(path, e.target.value)}
                    sx={{ minWidth: 150 }}
                >
                    {typeOptions}
                </TextField>
                <FormControlLabel
                    sx={{ m: 0, whiteSpace: 'nowrap' }}
                    control={
                        <Switch
                            size="small"
                            checked={Boolean(prop.required)}
                            onChange={(e) => onFieldChange(path, 'required', e.target.checked)}
                        />
                    }
                    label="Required"
                />
                <Stack direction="row">
                    {isObject && (
                        <Tooltip title={prop.isExpanded ? 'Collapse' : 'Expand'}>
                            <IconButton size="small" onClick={() => onToggleExpanded(path)}>
                                {prop.isExpanded ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
                            </IconButton>
                        </Tooltip>
                    )}
                    {canRemove && (
                        <Tooltip title="Remove property">
                            <IconButton size="small" color="error" onClick={() => onRemove(path)}>
                                <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Stack>
            </Stack>

            {/* Dynamic reference type (Jarvis Reference / External API Call) */}
            {isDynamicRef && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    This property references the “{dynamicRefLabel}” schema.
                </Typography>
            )}

            {/* Existing Schema reference (j_type_ref): pick a client and one of its types */}
            {isTypeRef && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1.5 }}>
                    <TextField
                        size="small"
                        select
                        label="Client"
                        value={prop.refClient || ''}
                        onChange={handleClientChange}
                        sx={{ minWidth: 200 }}
                    >
                        {referenceClients.map((client) => (
                            <MenuItem key={client.value} value={client.value}>
                                {client.label}
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        size="small"
                        select
                        label="Schema"
                        value={prop.refTypeId || ''}
                        disabled={!prop.refClient}
                        onChange={(e) => onFieldChange(path, 'refTypeId', e.target.value)}
                        sx={{ flex: 1, minWidth: 200 }}
                    >
                        {clientTypes.length === 0 ? (
                            <MenuItem value="" disabled>
                                No schemas available
                            </MenuItem>
                        ) : (
                            clientTypes.map((type) => (
                                <MenuItem key={type.id} value={type.id}>
                                    {type.title}
                                </MenuItem>
                            ))
                        )}
                    </TextField>
                </Stack>
            )}

            {/* String: enum */}
            {isString && <Box sx={{ mt: 1.5 }}>{enumField}</Box>}

            {/* Number / Integer: min, max, enum */}
            {isNumeric && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1.5 }}>
                    <TextField
                        size="small"
                        type="number"
                        label="Minimum"
                        value={prop.minimum}
                        onChange={(e) => onFieldChange(path, 'minimum', e.target.value)}
                        sx={{ width: { sm: 140 } }}
                    />
                    <TextField
                        size="small"
                        type="number"
                        label="Maximum"
                        value={prop.maximum}
                        onChange={(e) => onFieldChange(path, 'maximum', e.target.value)}
                        sx={{ width: { sm: 140 } }}
                    />
                    {enumField}
                </Stack>
            )}

            {/* Object: additionalProperties + nested */}
            {isObject && prop.isExpanded && (
                <Box sx={{ mt: 1.5 }}>
                    <FormControlLabel
                        control={
                            <Switch
                                size="small"
                                checked={Boolean(prop.additionalProperties)}
                                onChange={(e) => onFieldChange(path, 'additionalProperties', e.target.checked)}
                            />
                        }
                        label="Allow additional properties"
                    />
                    <Box sx={{ mt: 1, ml: 1, pl: 2, borderLeft: '2px solid', borderColor: 'divider' }}>
                        {prop.nestedProperties.map((nestedProp) => (
                            <PropertyRow
                                key={nestedProp.id}
                                prop={nestedProp}
                                path={[...path, nestedProp.id]}
                                level={level + 1}
                                canRemove={prop.nestedProperties.length > 1}
                                dynamicTypes={dynamicTypes}
                                referenceClients={referenceClients}
                                onFieldChange={onFieldChange}
                                onTypeChange={onTypeChange}
                                onRemove={onRemove}
                                onToggleExpanded={onToggleExpanded}
                                onAddNested={onAddNested}
                            />
                        ))}
                        <Button
                            size="small"
                            startIcon={<AddIcon />}
                            onClick={() => onAddNested(path)}
                            sx={{ mt: 0.5, textTransform: 'none' }}
                        >
                            Add nested property
                        </Button>
                    </Box>
                </Box>
            )}
        </Paper>
    );
};

PropertyRow.propTypes = {
    prop: PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        key: PropTypes.string,
        type: PropTypes.string,
        required: PropTypes.bool,
        enumValues: PropTypes.array,
        minimum: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        maximum: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        additionalProperties: PropTypes.bool,
        refClient: PropTypes.string,
        refTypeId: PropTypes.string,
        isExpanded: PropTypes.bool,
        nestedProperties: PropTypes.array
    }),
    path: PropTypes.array,
    level: PropTypes.number,
    canRemove: PropTypes.bool,
    dynamicTypes: PropTypes.object,
    referenceClients: PropTypes.array,
    onFieldChange: PropTypes.func,
    onTypeChange: PropTypes.func,
    onRemove: PropTypes.func,
    onToggleExpanded: PropTypes.func,
    onAddNested: PropTypes.func
};

// Detect a row's editor type from an existing value (used when seeding from form data).
const detectTypeFromValue = (value, typesMap = {}) => {
    if (typeof value === 'string') return 'string';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';

    if (value && typeof value === 'object') {
        if (value.j_ref) {
            const jrefType = Object.entries(typesMap).find(([, val]) => val === 'j_ref')?.[1];
            return jrefType || 'object';
        }
        if (value.j_data) {
            const jdataType = Object.entries(typesMap).find(([, val]) => val === 'j_data_external')?.[1];
            return jdataType || 'object';
        }
        return 'object';
    }
    return 'string';
};

// Detect a row's editor type from an existing JSON schema property (used when seeding from a schema).
const detectTypeFromSchema = (propSchema = {}) => {
    if (propSchema.j_type_ref) return TYPE_REF;
    if (PRIMITIVE_TYPES.includes(propSchema.type)) return propSchema.type;
    if (propSchema.type === 'object' || propSchema.properties) return 'object';
    return 'string';
};

// Seed the editable rows from existing form data, detecting each type from its value.
const initializePropertiesFromFormData = (data, idOffset = 0, typesMap = {}) => {
    if (!data || Object.keys(data).length === 0) {
        return [emptyRow(idOffset)];
    }

    return Object.keys(data).map((key, index) => {
        const value = data[key];
        const type = detectTypeFromValue(value, typesMap);
        const propId = Date.now() + idOffset + index;

        return {
            ...emptyRow(propId),
            id: propId,
            key,
            type,
            nestedProperties: type === 'object' ? initializePropertiesFromFormData(value, propId * 1000, typesMap) : [],
            isExpanded: type === 'object'
        };
    });
};

// Seed the editable rows from an existing JSON schema, reading each type/constraint from it.
const initializePropertiesFromSchema = (schema = {}, idOffset = 0) => {
    const properties = schema && schema.properties;
    const requiredList = (schema && schema.required) || [];
    if (!properties || Object.keys(properties).length === 0) {
        return [emptyRow(idOffset)];
    }

    return Object.keys(properties).map((key, index) => {
        const propSchema = properties[key] || {};
        const type = detectTypeFromSchema(propSchema);
        const propId = Date.now() + idOffset + index;

        return {
            ...emptyRow(propId),
            id: propId,
            key,
            type,
            required: requiredList.includes(key),
            enumValues: Array.isArray(propSchema.enum) ? propSchema.enum.map(String) : [],
            minimum: propSchema.minimum ?? '',
            maximum: propSchema.maximum ?? '',
            additionalProperties: propSchema.additionalProperties === true,
            refClient: propSchema.j_type_ref?.client || '',
            refTypeId: propSchema.j_type_ref?.filters?.j_id || '',
            nestedProperties: type === 'object' ? initializePropertiesFromSchema(propSchema, propId * 1000) : [],
            isExpanded: type === 'object'
        };
    });
};

/**
 * SchemaBuilder renders a visual editor for defining a JSON-schema's properties: key, type
 * (string / number / integer / boolean / object + API-provided "additional types"), with
 * per-property enums, numeric min/max, required flags, arbitrarily nested objects and
 * additionalProperties. It is the shared "create schema" UI used both as the default
 * authoring mode on the Create/Edit Type screen and inside CustomAdditionalPropertyField
 * (which layers a "fill the values" form on top of it).
 *
 * Seeding: pass `schema` to seed from an existing JSON schema, or `formData` to seed from
 * existing values. The built schema ({ type: 'object', properties: {...} }) is emitted
 * through `onSchemaChange` whenever the definition changes.
 */
const SchemaBuilder = ({ schema, formData, onSchemaChange, onDropPropertyClick, title, embedded, referenceClients }) => {
    const seedFromSchema = Boolean(schema);

    const [properties, setProperties] = useState(() =>
        seedFromSchema ? initializePropertiesFromSchema(schema) : initializePropertiesFromFormData(formData)
    );
    const [rootAdditionalProperties, setRootAdditionalProperties] = useState(() => Boolean(schema && schema.additionalProperties === true));

    // Dynamic types fetched from API. Format: { "External Data": "j_data_external", "J Ref": "j_ref" }
    const [dynamicTypes, setDynamicTypes] = useState({});
    // Schemas for the dynamic types. Format: { "j_ref": { schema object }, ... }
    const [dynamicTypeSchemas, setDynamicTypeSchemas] = useState({});

    // Skip emitting the very first (mount) build when seeding from a schema, so merely
    // opening the visual editor never overwrites an existing schema — only user edits do.
    const hasUserEdited = useRef(false);

    // Fetch dynamic types and their schemas once on mount
    useEffect(() => {
        const fetchDynamicTypes = async () => {
            let typesList = {};
            try {
                const mappingResponse = await axios.get(`${JARVIS_SERVER_URL}/v1/feeds/core/mapping_list/699572b0a15183825998df16`);
                typesList = mappingResponse.data?.list || {};
            } catch (error) {
                console.error('Error fetching dynamic types:', error);
            }

            // Always offer the known reference types (Jarvis Reference / External API Call),
            // even if the mapping list is empty or omits them.
            const merged = { ...typesList };
            const presentValues = new Set(Object.values(merged));
            KNOWN_REFERENCE_TYPES.forEach(({ value, label }) => {
                if (!presentValues.has(value)) merged[label] = value;
            });
            setDynamicTypes(merged);

            const uniqueValues = [...new Set(Object.values(merged))];
            const schemas = await Promise.all(
                uniqueValues.map(async (typeValue) => {
                    try {
                        const schemaResponse = await getTypeSchema('core', typeValue, { resolve_refs: true });
                        return { typeValue, schema: schemaResponse.data?.j_json_schema };
                    } catch (error) {
                        console.error(`Error fetching schema for ${typeValue}:`, error);
                        return { typeValue, schema: null };
                    }
                })
            );
            const schemasMap = schemas.reduce((acc, { typeValue, schema: typeSchema }) => {
                if (typeSchema) acc[typeValue] = typeSchema;
                return acc;
            }, {});
            setDynamicTypeSchemas(schemasMap);
        };

        fetchDynamicTypes();
    }, []);

    // Re-seed when external form data brings in keys we don't have yet (value-seed mode only).
    useEffect(() => {
        if (seedFromSchema || !formData || Object.keys(formData).length === 0) return;

        const currentKeys = properties.map((p) => p.key).filter((k) => k);
        const formDataKeys = Object.keys(formData);
        const hasNewKeys = formDataKeys.some((key) => !currentKeys.includes(key));
        const hasEmptyKeys = properties.length === 1 && !properties[0].key;

        if (hasNewKeys || hasEmptyKeys) {
            setProperties(initializePropertiesFromFormData(formData, 0, dynamicTypes));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, dynamicTypes]);

    // Build the JSON schema for a single property from its editor config (recursive)
    const createPropertySchema = (prop) => {
        const { type, nestedProperties = [], enumValues = [], minimum, maximum, additionalProperties, refClient, refTypeId } = prop;

        // Reference to an already-created schema in any client.
        if (type === TYPE_REF) {
            return {
                j_type_ref: {
                    client: refClient || '',
                    localFieldPath: 'j_json_schema',
                    filters: { j_id: refTypeId || '' }
                }
            };
        }

        if (type === 'string') {
            const result = { type: 'string' };
            if (enumValues.length > 0) result.enum = enumValues;
            return result;
        }

        if (NUMERIC_TYPES.includes(type)) {
            const result = { type };
            if (minimum !== '' && minimum != null) result.minimum = Number(minimum);
            if (maximum !== '' && maximum != null) result.maximum = Number(maximum);
            if (enumValues.length > 0) result.enum = enumValues.map(Number);
            return result;
        }

        if (type === 'boolean') return { type: 'boolean' };

        if (type === 'object') {
            const objProperties = {};
            const required = [];
            nestedProperties.forEach((nestedProp) => {
                if (nestedProp.key && nestedProp.key.trim() !== '') {
                    objProperties[nestedProp.key] = createPropertySchema(nestedProp);
                    if (nestedProp.required) required.push(nestedProp.key);
                }
            });
            const result = { type: 'object', properties: objProperties };
            if (required.length > 0) result.required = required;
            if (additionalProperties) result.additionalProperties = true;
            return result;
        }

        // Dynamic type fetched from API
        if (dynamicTypeSchemas[type]) {
            return dynamicTypeSchemas[type];
        }

        return { type: 'string' };
    };

    // Recursively update a property at a given path (path is an array of ids)
    const updateNestedProperty = (propsList, path, updater) => {
        if (path.length === 0) return propsList;
        const [currentId, ...restPath] = path;

        return propsList.map((prop) => {
            if (prop.id === currentId) {
                if (restPath.length === 0) return updater(prop);
                return { ...prop, nestedProperties: updateNestedProperty(prop.nestedProperties, restPath, updater) };
            }
            return prop;
        });
    };

    const markEdited = () => {
        hasUserEdited.current = true;
    };

    const handleFieldChange = (path, field, value) => {
        markEdited();
        setProperties((prev) => updateNestedProperty(prev, path, (prop) => ({ ...prop, [field]: value })));
    };

    const handleTypeChange = (path, newType) => {
        markEdited();
        setProperties((prev) => updateNestedProperty(prev, path, (prop) => resetTypeConfig(prop, newType)));
    };

    const handleAddProperty = (path = []) => {
        markEdited();
        const newProp = emptyRow();

        if (path.length === 0) {
            setProperties((prev) => [...prev, newProp]);
        } else {
            setProperties((prev) =>
                updateNestedProperty(prev, path, (prop) => ({ ...prop, nestedProperties: [...prop.nestedProperties, newProp] }))
            );
        }
    };

    const handleRemoveProperty = (path) => {
        markEdited();
        if (path.length === 1) {
            setProperties((prev) => {
                const filtered = prev.filter((prop) => prop.id !== path[0]);
                if (filtered.length === 0) onDropPropertyClick?.();
                return filtered;
            });
        } else {
            const parentPath = path.slice(0, -1);
            const idToRemove = path[path.length - 1];
            setProperties((prev) =>
                updateNestedProperty(prev, parentPath, (prop) => ({
                    ...prop,
                    nestedProperties: prop.nestedProperties.filter((nested) => nested.id !== idToRemove)
                }))
            );
        }
    };

    const toggleExpanded = (path) => {
        setProperties((prev) => updateNestedProperty(prev, path, (prop) => ({ ...prop, isExpanded: !prop.isExpanded })));
    };

    // Build the unified schema from all properties (recursive)
    const unifiedSchema = useMemo(() => {
        const schemaProperties = {};
        const required = [];
        properties.forEach((prop) => {
            if (prop.key && prop.key.trim() !== '') {
                schemaProperties[prop.key] = createPropertySchema(prop);
                if (prop.required) required.push(prop.key);
            }
        });
        const result = { type: 'object', properties: schemaProperties };
        if (required.length > 0) result.required = required;
        if (rootAdditionalProperties) result.additionalProperties = true;
        return result;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [properties, dynamicTypeSchemas, rootAdditionalProperties]);

    // Emit the built schema upward. When seeding from a schema we skip the mount build so
    // opening the editor doesn't clobber the existing schema before the user edits anything.
    useEffect(() => {
        if (seedFromSchema && !hasUserEdited.current) return;
        onSchemaChange?.(unifiedSchema);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [unifiedSchema]);

    const content = (
        <Box>
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                alignItems={{ sm: 'center' }}
                justifyContent="space-between"
                sx={{ mb: 2 }}
            >
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {title}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                    <FormControlLabel
                        sx={{ m: 0 }}
                        control={
                            <Switch
                                size="small"
                                checked={rootAdditionalProperties}
                                onChange={(e) => {
                                    markEdited();
                                    setRootAdditionalProperties(e.target.checked);
                                }}
                            />
                        }
                        label="Allow additional properties"
                    />
                    <Button
                        variant="contained"
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() => handleAddProperty([])}
                        sx={{ textTransform: 'none' }}
                    >
                        Add property
                    </Button>
                </Stack>
            </Stack>

            {properties.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                    No properties defined yet. Use “Add property” to start building the schema.
                </Typography>
            ) : (
                properties.map((prop) => (
                    <PropertyRow
                        key={prop.id}
                        prop={prop}
                        path={[prop.id]}
                        level={0}
                        canRemove={properties.length > 1}
                        dynamicTypes={dynamicTypes}
                        referenceClients={referenceClients}
                        onFieldChange={handleFieldChange}
                        onTypeChange={handleTypeChange}
                        onRemove={handleRemoveProperty}
                        onToggleExpanded={toggleExpanded}
                        onAddNested={handleAddProperty}
                    />
                ))
            )}
        </Box>
    );

    if (embedded) return content;

    return (
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default' }}>
            {content}
        </Paper>
    );
};

SchemaBuilder.propTypes = {
    schema: PropTypes.shape({
        properties: PropTypes.object,
        required: PropTypes.array,
        additionalProperties: PropTypes.bool
    }),
    formData: PropTypes.shape({}),
    onSchemaChange: PropTypes.func,
    onDropPropertyClick: PropTypes.func,
    title: PropTypes.string,
    embedded: PropTypes.bool,
    referenceClients: PropTypes.arrayOf(
        PropTypes.shape({
            value: PropTypes.string,
            label: PropTypes.string,
            types: PropTypes.array
        })
    )
};

SchemaBuilder.defaultProps = {
    title: 'Define Properties',
    embedded: false,
    referenceClients: []
};

export default SchemaBuilder;
