import { useState } from 'react';
import PropTypes from 'prop-types';
import {
    Paper,
    Typography,
    Box,
    ButtonGroup,
    Button,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    IconButton,
    Chip,
    FormControlLabel,
    Switch,
    Grid,
    Tooltip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

const PropertySearchComponent = ({
    propertyFilters,
    setPropertyFilters,
    propertyQueryGroups,
    setPropertyQueryGroups,
    nextPropertyGroupId,
    setNextPropertyGroupId,
    schemaProperties
}) => {
    const [propertySearchMode, setPropertySearchMode] = useState('simple');

    // State to track which filters/conditions are in compressed view
    const [compressedFilters, setCompressedFilters] = useState(new Set());
    const [compressedConditions, setCompressedConditions] = useState(new Set());

    // Helper function to get property hierarchy with nested structure
    const getPropertyHierarchy = () => {
        const hierarchy = {};

        schemaProperties.forEach((prop) => {
            const pathParts = prop.path.split('.');
            let currentLevel = hierarchy;

            // Build nested structure
            pathParts.forEach((part, index) => {
                const cleanPart = part.replace(/\[\d+\]/, ''); // Remove array notation

                if (!currentLevel[cleanPart]) {
                    currentLevel[cleanPart] = {
                        displayName: cleanPart,
                        path: pathParts.slice(0, index + 1).join('.'),
                        type: prop.type,
                        isNested: index < pathParts.length - 1,
                        children: {},
                        hasChildren: false
                    };
                }

                // Mark as having children if this is not the last part
                if (index < pathParts.length - 1) {
                    currentLevel[cleanPart].hasChildren = true;
                }

                currentLevel = currentLevel[cleanPart].children;
            });
        });

        return hierarchy;
    };

    // Helper function to get children of a specific property path
    const getPropertyChildren = (propertyPath) => {
        const hierarchy = getPropertyHierarchy();
        const pathParts = propertyPath.split('.');
        const currentLevel = hierarchy;

        // Navigate to the specified path using reduce instead of for...of loop
        const result = pathParts.reduce((level, part) => {
            const cleanPart = part.replace(/\[\d+\]/, '');
            if (level[cleanPart]) {
                return level[cleanPart].children;
            }
            return null;
        }, currentLevel);

        return result || {};
    };

    // Helper function to build the full property path from nested selections
    const buildPropertyPath = (propertyLevels) => propertyLevels.filter((level) => level).join('.');

    // Helper function to check if a path is complete (leaf node or can be used for filtering)
    const isCompletePath = (propertyLevels) => {
        const path = buildPropertyPath(propertyLevels);
        if (!path) return false;

        // Only consider it complete if we've reached a true leaf node (no children available)
        const children = getPropertyChildren(path);
        return Object.keys(children).length === 0;
    };

    // Helper function to format path for display
    const formatPathDisplay = (propertyLevels) => propertyLevels.filter((level) => level).join(' → ');

    // Simple property filter functions with unlimited nesting
    const addPropertyFilter = () => {
        setPropertyFilters([
            ...propertyFilters,
            {
                propertyLevels: [''], // Array to store each level of nesting
                value: '',
                operator: 'contains'
            }
        ]);
    };

    const removePropertyFilter = (index) => {
        if (propertyFilters.length > 1) {
            setPropertyFilters(propertyFilters.filter((_, i) => i !== index));
            // Remove from compressed state
            const newCompressed = new Set(compressedFilters);
            newCompressed.delete(index);
            setCompressedFilters(newCompressed);
        }
    };

    const updatePropertyFilter = (index, field, value, levelIndex = null) => {
        const newFilters = [...propertyFilters];

        if (field === 'propertyLevel' && levelIndex !== null) {
            // Update specific property level
            newFilters[index].propertyLevels[levelIndex] = value;
            // Clear any deeper levels when a parent changes
            newFilters[index].propertyLevels = newFilters[index].propertyLevels.slice(0, levelIndex + 1);

            // Check if this should be compressed
            if (isCompletePath(newFilters[index].propertyLevels)) {
                const newCompressed = new Set(compressedFilters);
                newCompressed.add(index);
                setCompressedFilters(newCompressed);
            }
        } else if (field === 'propertyLevels') {
            newFilters[index].propertyLevels = value;
        } else {
            newFilters[index][field] = value;
        }

        setPropertyFilters(newFilters);
    };

    // Function to toggle compressed view for filters
    const toggleFilterCompressed = (index) => {
        const newCompressed = new Set(compressedFilters);
        if (newCompressed.has(index)) {
            newCompressed.delete(index);
        } else {
            newCompressed.add(index);
        }
        setCompressedFilters(newCompressed);
    };

    // Advanced property query functions with unlimited nesting
    const addPropertyQueryGroup = () => {
        const newGroup = {
            id: nextPropertyGroupId,
            logicalOperator: 'AND',
            conditions: [{ propertyLevels: [''], operator: 'contains', value: '', not: false }]
        };
        setPropertyQueryGroups([...propertyQueryGroups, newGroup]);
        setNextPropertyGroupId(nextPropertyGroupId + 1);
    };

    const removePropertyQueryGroup = (groupId) => {
        if (propertyQueryGroups.length > 1) {
            setPropertyQueryGroups(propertyQueryGroups.filter((group) => group.id !== groupId));
        }
    };

    const updatePropertyQueryGroup = (groupId, property, value) => {
        setPropertyQueryGroups(propertyQueryGroups.map((group) => (group.id === groupId ? { ...group, [property]: value } : group)));
    };

    const addConditionToPropertyGroup = (groupId) => {
        setPropertyQueryGroups(
            propertyQueryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: [...group.conditions, { propertyLevels: [''], operator: 'contains', value: '', not: false }]
                      }
                    : group
            )
        );
    };

    const removeConditionFromPropertyGroup = (groupId, conditionIndex) => {
        setPropertyQueryGroups(
            propertyQueryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: group.conditions.filter((_, index) => index !== conditionIndex)
                      }
                    : group
            )
        );

        // Remove from compressed state
        const conditionKey = `${groupId}-${conditionIndex}`;
        const newCompressed = new Set(compressedConditions);
        newCompressed.delete(conditionKey);
        setCompressedConditions(newCompressed);
    };

    const updateConditionInPropertyGroup = (groupId, conditionIndex, property, value, levelIndex = null) => {
        const conditionKey = `${groupId}-${conditionIndex}`;

        setPropertyQueryGroups(
            propertyQueryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: group.conditions.map((condition, index) => {
                              if (index === conditionIndex) {
                                  if (property === 'propertyLevel' && levelIndex !== null) {
                                      const updatedCondition = { ...condition };
                                      updatedCondition.propertyLevels[levelIndex] = value;
                                      // Clear any deeper levels when a parent changes
                                      updatedCondition.propertyLevels = updatedCondition.propertyLevels.slice(0, levelIndex + 1);

                                      // Check if this should be compressed
                                      if (isCompletePath(updatedCondition.propertyLevels)) {
                                          const newCompressed = new Set(compressedConditions);
                                          newCompressed.add(conditionKey);
                                          setCompressedConditions(newCompressed);
                                      }

                                      return updatedCondition;
                                  }
                                  return { ...condition, [property]: value };
                              }
                              return condition;
                          })
                      }
                    : group
            )
        );
    };

    // Function to toggle compressed view for conditions
    const toggleConditionCompressed = (groupId, conditionIndex) => {
        const conditionKey = `${groupId}-${conditionIndex}`;
        const newCompressed = new Set(compressedConditions);
        if (newCompressed.has(conditionKey)) {
            newCompressed.delete(conditionKey);
        } else {
            newCompressed.add(conditionKey);
        }
        setCompressedConditions(newCompressed);
    };

    // Get display name for nested property path
    const getPropertyDisplayName = (propertyLevels) => {
        const fullPath = buildPropertyPath(propertyLevels);
        const nestedProp = schemaProperties.find((p) => p.path === fullPath);
        return nestedProp ? nestedProp.displayName : fullPath;
    };

    // Get the actual path to use for filtering
    const getActualPropertyPath = (filter) => buildPropertyPath(filter.propertyLevels);

    // Render compressed property path display
    const renderCompressedPropertyPath = (
        propertyLevels,
        onEdit,
        onOperatorChange,
        onValueChange,
        operator,
        value,
        showNot = false,
        notValue = false,
        onNotChange = null
    ) => {
        const pathDisplay = formatPathDisplay(propertyLevels);

        return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                {/* NOT switch for advanced mode */}
                {showNot && (
                    <FormControlLabel
                        control={<Switch checked={notValue} onChange={(e) => onNotChange && onNotChange(e.target.checked)} size="small" />}
                        label="NOT"
                        sx={{ mr: 1 }}
                    />
                )}

                {/* Compressed path display */}
                <Tooltip title="Click to edit property path">
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            backgroundColor: '#e3f2fd',
                            border: '1px solid #90caf9',
                            borderRadius: 1,
                            px: 1.5,
                            py: 0.5,
                            cursor: 'pointer',
                            minWidth: 160,
                            '&:hover': {
                                backgroundColor: '#bbdefb',
                                '& .edit-icon': {
                                    opacity: 1
                                }
                            }
                        }}
                        onClick={onEdit}
                    >
                        <Typography variant="body2" sx={{ fontWeight: 'medium', mr: 1 }}>
                            {pathDisplay || 'Select property...'}
                        </Typography>
                        <EditIcon
                            className="edit-icon"
                            sx={{
                                fontSize: 14,
                                opacity: 0,
                                transition: 'opacity 0.2s'
                            }}
                        />
                    </Box>
                </Tooltip>

                {/* Operator */}
                <FormControl size="small" sx={{ minWidth: 120 }}>
                    <InputLabel>Operator</InputLabel>
                    <Select value={operator} label="Operator" onChange={(e) => onOperatorChange(e.target.value)}>
                        <MenuItem value="contains">Contains</MenuItem>
                        <MenuItem value="equals">Equals</MenuItem>
                        <MenuItem value="starts_with">Starts with</MenuItem>
                        <MenuItem value="ends_with">Ends with</MenuItem>
                    </Select>
                </FormControl>

                {/* Value */}
                <TextField
                    label="Value"
                    value={value}
                    onChange={(e) => onValueChange(e.target.value)}
                    size="small"
                    sx={{ flexGrow: 1, minWidth: 200 }}
                    placeholder="Enter value"
                />
            </Box>
        );
    };

    // Render property level dropdowns for unlimited nesting
    const renderPropertyLevelDropdowns = (propertyLevels, onLevelChange, disabled = false) => {
        const dropdowns = [];
        let currentOptions = getPropertyHierarchy();

        // Use traditional for loop instead of for...of to avoid linter issues
        let levelIndex = 0;
        while (levelIndex < propertyLevels.length) {
            const currentValue = propertyLevels[levelIndex];
            const isLastLevel = levelIndex === propertyLevels.length - 1;

            // Create a snapshot of currentOptions for this iteration to avoid closure issues
            const optionsForThisLevel = { ...currentOptions };
            const currentLevelIndex = levelIndex;

            dropdowns.push(
                <Grid item xs={12} sm={6} md={3} key={levelIndex}>
                    <FormControl fullWidth size="small">
                        <InputLabel>{levelIndex === 0 ? 'Property' : `Level ${levelIndex + 1}`}</InputLabel>
                        <Select
                            value={currentValue}
                            label={levelIndex === 0 ? 'Property' : `Level ${levelIndex + 1}`}
                            onChange={(e) => onLevelChange(currentLevelIndex, e.target.value)}
                            disabled={disabled}
                        >
                            {Object.keys(optionsForThisLevel).map((propKey) => {
                                const prop = optionsForThisLevel[propKey];
                                return (
                                    <MenuItem key={propKey} value={propKey}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                                            <Box>
                                                <Typography variant="body2">{propKey}</Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Type: {prop.type || 'object'}
                                                </Typography>
                                            </Box>
                                            {prop.hasChildren && (
                                                <Typography variant="caption" color="primary" sx={{ fontWeight: 'bold' }}>
                                                    nested
                                                </Typography>
                                            )}
                                        </Box>
                                    </MenuItem>
                                );
                            })}
                        </Select>
                    </FormControl>
                </Grid>
            );

            // Move to the next level if a value is selected
            if (currentValue && currentOptions[currentValue]) {
                currentOptions = currentOptions[currentValue].children;

                // Add a new level if this level has children and is the last level
                if (isLastLevel && currentOptions && Object.keys(currentOptions).length > 0) {
                    const newLevels = [...propertyLevels, ''];
                    // Update the propertyLevels to include the new empty level
                    setTimeout(() => {
                        if (onLevelChange.updateLevels) {
                            onLevelChange.updateLevels(newLevels);
                        }
                    }, 0);
                    break;
                }
            } else {
                break;
            }

            levelIndex += 1; // Use += instead of ++
        }

        return dropdowns;
    };

    const propertyHierarchy = getPropertyHierarchy();

    return (
        <Paper sx={{ p: 1, mb: 0.5 }}>
            {/* Header and Toggle - made compact */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'medium' }}>
                        Search by Properties
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Filter instances by their schema properties. Supports unlimited nested properties.
                    </Typography>
                </Box>
                <ButtonGroup variant="outlined" size="small">
                    <Button
                        variant={propertySearchMode === 'simple' ? 'contained' : 'outlined'}
                        onClick={() => setPropertySearchMode('simple')}
                        size="small"
                    >
                        Single Property Search
                    </Button>
                    <Button
                        variant={propertySearchMode === 'advanced' ? 'contained' : 'outlined'}
                        onClick={() => setPropertySearchMode('advanced')}
                        size="small"
                    >
                        Multi Property Search
                    </Button>
                </ButtonGroup>
            </Box>

            {/* Simple Property Filters */}
            {propertySearchMode === 'simple' && (
                <Box>
                    {propertyFilters.map((filter, index) => (
                        <Box key={index} sx={{ mb: 2, border: '1px solid #e0e0e0', borderRadius: 1, p: 1 }}>
                            {compressedFilters.has(index) && isCompletePath(filter.propertyLevels) ? (
                                // Compressed view
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {renderCompressedPropertyPath(
                                        filter.propertyLevels,
                                        () => toggleFilterCompressed(index),
                                        (value) => updatePropertyFilter(index, 'operator', value),
                                        (value) => updatePropertyFilter(index, 'value', value),
                                        filter.operator,
                                        filter.value
                                    )}
                                    <IconButton
                                        onClick={() => removePropertyFilter(index)}
                                        disabled={propertyFilters.length === 1}
                                        color="error"
                                        size="small"
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </Box>
                            ) : (
                                // Expanded view
                                <>
                                    {/* Property Level Dropdowns */}
                                    <Grid container spacing={1} sx={{ mb: 1 }}>
                                        {renderPropertyLevelDropdowns(
                                            filter.propertyLevels,
                                            Object.assign(
                                                (levelIndex, value) => updatePropertyFilter(index, 'propertyLevel', value, levelIndex),
                                                {
                                                    updateLevels: (newLevels) => updatePropertyFilter(index, 'propertyLevels', newLevels)
                                                }
                                            )
                                        )}
                                    </Grid>

                                    {/* Operator and Value */}
                                    <Grid container spacing={1} sx={{ alignItems: 'center' }}>
                                        <Grid item xs={12} sm={3} md={2}>
                                            <FormControl fullWidth size="small">
                                                <InputLabel>Operator</InputLabel>
                                                <Select
                                                    value={filter.operator}
                                                    label="Operator"
                                                    onChange={(e) => updatePropertyFilter(index, 'operator', e.target.value)}
                                                >
                                                    <MenuItem value="contains">Contains</MenuItem>
                                                    <MenuItem value="equals">Equals</MenuItem>
                                                    <MenuItem value="starts_with">Starts with</MenuItem>
                                                    <MenuItem value="ends_with">Ends with</MenuItem>
                                                </Select>
                                            </FormControl>
                                        </Grid>

                                        <Grid item xs={12} sm={6} md={7}>
                                            <TextField
                                                label="Value"
                                                value={filter.value}
                                                onChange={(e) => updatePropertyFilter(index, 'value', e.target.value)}
                                                fullWidth
                                                size="small"
                                                placeholder="Enter value"
                                            />
                                        </Grid>

                                        <Grid item xs={12} sm={3} md={3}>
                                            <Box sx={{ display: 'flex', gap: 1 }}>
                                                {isCompletePath(filter.propertyLevels) && (
                                                    <Tooltip title="Compress view">
                                                        <IconButton
                                                            onClick={() => toggleFilterCompressed(index)}
                                                            size="small"
                                                            color="primary"
                                                        >
                                                            <EditIcon />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                <IconButton
                                                    onClick={() => removePropertyFilter(index)}
                                                    disabled={propertyFilters.length === 1}
                                                    color="error"
                                                    size="small"
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </Box>
                                        </Grid>
                                    </Grid>
                                </>
                            )}
                        </Box>
                    ))}

                    {/* Active Property Filters - made compact */}
                    {propertyFilters.some((f) => getActualPropertyPath(f) && f.value) && (
                        <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary" gutterBottom>
                                Active Property Filters:
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                {propertyFilters.map((filter, index) => {
                                    const actualPath = getActualPropertyPath(filter);
                                    if (actualPath && filter.value) {
                                        const displayName = getPropertyDisplayName(filter.propertyLevels);
                                        return (
                                            <Chip
                                                key={index}
                                                label={`${displayName} ${filter.operator} "${filter.value}"`}
                                                onDelete={() => removePropertyFilter(index)}
                                                size="small"
                                            />
                                        );
                                    }
                                    return null;
                                })}
                            </Box>
                        </Box>
                    )}
                </Box>
            )}

            {/* Advanced Property Query Builder - with unlimited nesting */}
            {propertySearchMode === 'advanced' && (
                <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                        Build complex property queries with AND, OR, and NOT operators. Groups are connected with AND logic.
                    </Typography>

                    {propertyQueryGroups.map((group, groupIndex) => (
                        <Paper key={group.id} sx={{ p: 1.5, mb: 1.5, backgroundColor: '#f8f9fa' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                <Typography variant="subtitle2" sx={{ mr: 2 }}>
                                    Group {groupIndex + 1}
                                </Typography>
                                <FormControl sx={{ minWidth: 100, mr: 2 }} size="small">
                                    <InputLabel>Logic</InputLabel>
                                    <Select
                                        value={group.logicalOperator}
                                        label="Logic"
                                        onChange={(e) => updatePropertyQueryGroup(group.id, 'logicalOperator', e.target.value)}
                                    >
                                        <MenuItem value="AND">AND</MenuItem>
                                        <MenuItem value="OR">OR</MenuItem>
                                    </Select>
                                </FormControl>
                                <IconButton
                                    onClick={() => removePropertyQueryGroup(group.id)}
                                    disabled={propertyQueryGroups.length === 1}
                                    color="error"
                                    size="small"
                                >
                                    <DeleteIcon />
                                </IconButton>
                            </Box>

                            {group.conditions.map((condition, conditionIndex) => {
                                const conditionKey = `${group.id}-${conditionIndex}`;
                                const isConditionCompressed = compressedConditions.has(conditionKey);

                                return (
                                    <Box key={conditionIndex} sx={{ mb: 2, border: '1px solid #ddd', borderRadius: 1, p: 1 }}>
                                        {isConditionCompressed && isCompletePath(condition.propertyLevels) ? (
                                            // Compressed view for advanced conditions
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                {renderCompressedPropertyPath(
                                                    condition.propertyLevels,
                                                    () => toggleConditionCompressed(group.id, conditionIndex),
                                                    (value) => updateConditionInPropertyGroup(group.id, conditionIndex, 'operator', value),
                                                    (value) => updateConditionInPropertyGroup(group.id, conditionIndex, 'value', value),
                                                    condition.operator,
                                                    condition.value,
                                                    true, // show NOT switch
                                                    condition.not,
                                                    (value) => updateConditionInPropertyGroup(group.id, conditionIndex, 'not', value)
                                                )}
                                                <IconButton
                                                    onClick={() => removeConditionFromPropertyGroup(group.id, conditionIndex)}
                                                    disabled={group.conditions.length === 1}
                                                    color="error"
                                                    size="small"
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </Box>
                                        ) : (
                                            // Expanded view for advanced conditions
                                            <>
                                                {/* NOT Switch */}
                                                <Box sx={{ mb: 1 }}>
                                                    <FormControlLabel
                                                        control={
                                                            <Switch
                                                                checked={condition.not}
                                                                onChange={(e) =>
                                                                    updateConditionInPropertyGroup(
                                                                        group.id,
                                                                        conditionIndex,
                                                                        'not',
                                                                        e.target.checked
                                                                    )
                                                                }
                                                                size="small"
                                                            />
                                                        }
                                                        label="NOT"
                                                        sx={{ fontSize: '0.75rem' }}
                                                    />
                                                </Box>

                                                {/* Property Level Dropdowns */}
                                                <Grid container spacing={1} sx={{ mb: 1 }}>
                                                    {renderPropertyLevelDropdowns(
                                                        condition.propertyLevels,
                                                        Object.assign(
                                                            (levelIndex, value) =>
                                                                updateConditionInPropertyGroup(
                                                                    group.id,
                                                                    conditionIndex,
                                                                    'propertyLevel',
                                                                    value,
                                                                    levelIndex
                                                                ),
                                                            {
                                                                updateLevels: (newLevels) =>
                                                                    updateConditionInPropertyGroup(
                                                                        group.id,
                                                                        conditionIndex,
                                                                        'propertyLevels',
                                                                        newLevels
                                                                    )
                                                            }
                                                        )
                                                    )}
                                                </Grid>

                                                {/* Operator and Value */}
                                                <Grid container spacing={1} sx={{ alignItems: 'center' }}>
                                                    <Grid item xs={12} sm={3} md={2}>
                                                        <FormControl fullWidth size="small">
                                                            <InputLabel>Operator</InputLabel>
                                                            <Select
                                                                value={condition.operator}
                                                                label="Operator"
                                                                onChange={(e) =>
                                                                    updateConditionInPropertyGroup(
                                                                        group.id,
                                                                        conditionIndex,
                                                                        'operator',
                                                                        e.target.value
                                                                    )
                                                                }
                                                            >
                                                                <MenuItem value="contains">Contains</MenuItem>
                                                                <MenuItem value="equals">Equals</MenuItem>
                                                                <MenuItem value="starts_with">Starts with</MenuItem>
                                                                <MenuItem value="ends_with">Ends with</MenuItem>
                                                            </Select>
                                                        </FormControl>
                                                    </Grid>

                                                    <Grid item xs={12} sm={6} md={7}>
                                                        <TextField
                                                            label="Value"
                                                            value={condition.value}
                                                            onChange={(e) =>
                                                                updateConditionInPropertyGroup(
                                                                    group.id,
                                                                    conditionIndex,
                                                                    'value',
                                                                    e.target.value
                                                                )
                                                            }
                                                            fullWidth
                                                            size="small"
                                                            placeholder="Enter value"
                                                        />
                                                    </Grid>

                                                    <Grid item xs={12} sm={3} md={3}>
                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                            {isCompletePath(condition.propertyLevels) && (
                                                                <Tooltip title="Compress view">
                                                                    <IconButton
                                                                        onClick={() => toggleConditionCompressed(group.id, conditionIndex)}
                                                                        size="small"
                                                                        color="primary"
                                                                    >
                                                                        <EditIcon />
                                                                    </IconButton>
                                                                </Tooltip>
                                                            )}
                                                            <IconButton
                                                                onClick={() => removeConditionFromPropertyGroup(group.id, conditionIndex)}
                                                                disabled={group.conditions.length === 1}
                                                                color="error"
                                                                size="small"
                                                            >
                                                                <DeleteIcon />
                                                            </IconButton>
                                                        </Box>
                                                    </Grid>
                                                </Grid>
                                            </>
                                        )}
                                    </Box>
                                );
                            })}

                            <Button
                                variant="outlined"
                                onClick={() => addConditionToPropertyGroup(group.id)}
                                startIcon={<AddIcon />}
                                size="small"
                            >
                                Add Condition
                            </Button>
                        </Paper>
                    ))}

                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                        <Button variant="outlined" onClick={addPropertyQueryGroup} startIcon={<AddIcon />} size="small">
                            Add Group
                        </Button>
                    </Box>

                    {/* Query Preview - made compact */}
                    <Box sx={{ mt: 1 }}>
                        <Typography variant="caption" color="text.secondary" gutterBottom>
                            Property Query Preview:
                        </Typography>
                        <Paper sx={{ p: 1, backgroundColor: '#f9f9f9', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {propertyQueryGroups.map((group, groupIndex) => (
                                <div key={group.id}>
                                    {groupIndex > 0 && <strong> AND </strong>}
                                    <span>(</span>
                                    {group.conditions.map((condition, conditionIndex) => {
                                        const displayName = getPropertyDisplayName(condition.propertyLevels);
                                        return (
                                            <span key={conditionIndex}>
                                                {conditionIndex > 0 && <strong> {group.logicalOperator} </strong>}
                                                {condition.not && <strong>NOT </strong>}
                                                <span>
                                                    {displayName || '[property]'} {condition.operator} &quot;
                                                    {condition.value || '[value]'}&quot;
                                                </span>
                                            </span>
                                        );
                                    })}
                                    <span>)</span>
                                </div>
                            ))}
                        </Paper>
                    </Box>
                </Box>
            )}
        </Paper>
    );
};

PropertySearchComponent.propTypes = {
    propertyFilters: PropTypes.array.isRequired,
    setPropertyFilters: PropTypes.func.isRequired,
    propertyQueryGroups: PropTypes.array.isRequired,
    setPropertyQueryGroups: PropTypes.func.isRequired,
    nextPropertyGroupId: PropTypes.number.isRequired,
    setNextPropertyGroupId: PropTypes.func.isRequired,
    schemaProperties: PropTypes.array.isRequired
};

export default PropertySearchComponent;
