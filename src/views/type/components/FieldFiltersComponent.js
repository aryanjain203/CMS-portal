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
    Grid
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';

const FieldFiltersComponent = ({
    filterFields,
    setFilterFields,
    queryGroups,
    setQueryGroups,
    nextGroupId,
    setNextGroupId,
    availableFields,
    filterOperators,
    filterSearchMode,
    setFilterSearchMode
}) => {
    // Filter out unwanted fields from dropdown
    const getFilteredFields = () =>
        availableFields.filter((field) => {
            const fieldLower = field.toLowerCase();
            return field !== 'instance' && !fieldLower.includes('filterinstancehash') && !field.includes('filterInstanceHash');
        });

    // Simple filter functions
    const addFilterField = () => {
        setFilterFields([...filterFields, { field: '', operator: 'contains', value: '' }]);
    };

    const removeFilterField = (index) => {
        if (filterFields.length > 1) {
            const newFields = filterFields.filter((_, i) => i !== index);
            setFilterFields(newFields);
        }
    };

    const updateFilterField = (index, property, value) => {
        const newFields = [...filterFields];
        newFields[index][property] = value;
        setFilterFields(newFields);
    };

    // Advanced query functions
    const addQueryGroup = () => {
        const newGroup = {
            id: nextGroupId,
            logicalOperator: 'AND',
            conditions: [{ field: '', operator: 'contains', value: '', not: false }]
        };
        setQueryGroups([...queryGroups, newGroup]);
        setNextGroupId(nextGroupId + 1);
    };

    const removeQueryGroup = (groupId) => {
        if (queryGroups.length > 1) {
            setQueryGroups(queryGroups.filter((group) => group.id !== groupId));
        }
    };

    const updateQueryGroup = (groupId, property, value) => {
        setQueryGroups(queryGroups.map((group) => (group.id === groupId ? { ...group, [property]: value } : group)));
    };

    const addConditionToGroup = (groupId) => {
        setQueryGroups(
            queryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: [...group.conditions, { field: '', operator: 'contains', value: '', not: false }]
                      }
                    : group
            )
        );
    };

    const removeConditionFromGroup = (groupId, conditionIndex) => {
        setQueryGroups(
            queryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: group.conditions.filter((_, index) => index !== conditionIndex)
                      }
                    : group
            )
        );
    };

    const updateConditionInGroup = (groupId, conditionIndex, property, value) => {
        setQueryGroups(
            queryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: group.conditions.map((condition, index) =>
                              index === conditionIndex ? { ...condition, [property]: value } : condition
                          )
                      }
                    : group
            )
        );
    };

    return (
        <Paper sx={{ p: 1, mb: 0.5 }}>
            {/* Header and Toggle - made more compact */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'medium' }}>
                    Filter by Fields
                </Typography>
                <ButtonGroup variant="outlined" size="small">
                    <Button
                        variant={filterSearchMode === 'simple' ? 'contained' : 'outlined'}
                        onClick={() => setFilterSearchMode('simple')}
                        size="small"
                    >
                        Single Field Search
                    </Button>
                    <Button
                        variant={filterSearchMode === 'advanced' ? 'contained' : 'outlined'}
                        onClick={() => setFilterSearchMode('advanced')}
                        size="small"
                    >
                        Multi Field Search
                    </Button>
                </ButtonGroup>
            </Box>

            {/* Simple Field Filters */}
            {filterSearchMode === 'simple' && (
                <Box>
                    {filterFields.map((filter, index) => (
                        <Grid container spacing={1} key={index} sx={{ mb: 1, alignItems: 'center' }}>
                            <Grid item xs={12} sm={4} md={3}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Field</InputLabel>
                                    <Select
                                        value={filter.field}
                                        label="Field"
                                        onChange={(e) => updateFilterField(index, 'field', e.target.value)}
                                    >
                                        {getFilteredFields().map((field) => (
                                            <MenuItem key={field} value={field}>
                                                {field.replaceAll('_', ' ')}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid item xs={12} sm={3} md={2}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Operator</InputLabel>
                                    <Select
                                        value={filter.operator}
                                        label="Operator"
                                        onChange={(e) => updateFilterField(index, 'operator', e.target.value)}
                                    >
                                        {filterOperators.map((op) => (
                                            <MenuItem key={op.value} value={op.value}>
                                                {op.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            {filter.operator !== 'is_empty' && filter.operator !== 'is_not_empty' && (
                                <Grid item xs={12} sm={4} md={5}>
                                    <TextField
                                        label="Value"
                                        value={filter.value}
                                        onChange={(e) => updateFilterField(index, 'value', e.target.value)}
                                        fullWidth
                                        size="small"
                                        placeholder={filter.operator === 'is_any_of' ? 'value1, value2, value3' : 'Enter value'}
                                    />
                                </Grid>
                            )}

                            <Grid item xs={12} sm={1} md={1}>
                                <IconButton
                                    onClick={() => removeFilterField(index)}
                                    disabled={filterFields.length === 1}
                                    color="error"
                                    size="small"
                                    sx={{ ml: 1 }}
                                >
                                    <DeleteIcon />
                                </IconButton>
                            </Grid>
                        </Grid>
                    ))}

                    {/* Active Filters Display - made more compact */}
                    {filterFields.some((f) => f.field && (f.value || f.operator === 'is_empty' || f.operator === 'is_not_empty')) && (
                        <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary" gutterBottom>
                                Active Filters:
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                {filterFields.map((filter, index) => {
                                    if (
                                        filter.field &&
                                        (filter.value || filter.operator === 'is_empty' || filter.operator === 'is_not_empty')
                                    ) {
                                        return (
                                            <Chip
                                                key={index}
                                                label={`${filter.field} ${filter.operator} ${filter.value || ''}`}
                                                onDelete={() => removeFilterField(index)}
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

            {/* Advanced Field Query Builder - optimized for width */}
            {filterSearchMode === 'advanced' && (
                <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                        Build complex field queries with AND, OR, and NOT operators. Groups are connected with AND logic.
                    </Typography>

                    {queryGroups.map((group, groupIndex) => (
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
                                        onChange={(e) => updateQueryGroup(group.id, 'logicalOperator', e.target.value)}
                                    >
                                        <MenuItem value="AND">AND</MenuItem>
                                        <MenuItem value="OR">OR</MenuItem>
                                    </Select>
                                </FormControl>
                                <IconButton
                                    onClick={() => removeQueryGroup(group.id)}
                                    disabled={queryGroups.length === 1}
                                    color="error"
                                    size="small"
                                >
                                    <DeleteIcon />
                                </IconButton>
                            </Box>

                            {group.conditions.map((condition, conditionIndex) => (
                                <Grid container spacing={1} key={conditionIndex} sx={{ mb: 1, alignItems: 'center' }}>
                                    <Grid item xs={12} sm={2} md={1}>
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={condition.not}
                                                    onChange={(e) =>
                                                        updateConditionInGroup(group.id, conditionIndex, 'not', e.target.checked)
                                                    }
                                                    size="small"
                                                />
                                            }
                                            label="NOT"
                                            sx={{ fontSize: '0.75rem' }}
                                        />
                                    </Grid>

                                    <Grid item xs={12} sm={3} md={3}>
                                        <FormControl fullWidth size="small">
                                            <InputLabel>Field</InputLabel>
                                            <Select
                                                value={condition.field}
                                                label="Field"
                                                onChange={(e) => updateConditionInGroup(group.id, conditionIndex, 'field', e.target.value)}
                                            >
                                                {getFilteredFields().map((field) => (
                                                    <MenuItem key={field} value={field}>
                                                        {field.replaceAll('_', ' ')}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>

                                    <Grid item xs={12} sm={3} md={2}>
                                        <FormControl fullWidth size="small">
                                            <InputLabel>Operator</InputLabel>
                                            <Select
                                                value={condition.operator}
                                                label="Operator"
                                                onChange={(e) =>
                                                    updateConditionInGroup(group.id, conditionIndex, 'operator', e.target.value)
                                                }
                                            >
                                                {filterOperators.map((op) => (
                                                    <MenuItem key={op.value} value={op.value}>
                                                        {op.label}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>

                                    {condition.operator !== 'is_empty' && condition.operator !== 'is_not_empty' && (
                                        <Grid item xs={12} sm={3} md={4}>
                                            <TextField
                                                label="Value"
                                                value={condition.value}
                                                onChange={(e) => updateConditionInGroup(group.id, conditionIndex, 'value', e.target.value)}
                                                fullWidth
                                                size="small"
                                                placeholder={condition.operator === 'is_any_of' ? 'value1, value2, value3' : 'Enter value'}
                                            />
                                        </Grid>
                                    )}

                                    <Grid item xs={12} sm={1} md={1}>
                                        <IconButton
                                            onClick={() => removeConditionFromGroup(group.id, conditionIndex)}
                                            disabled={group.conditions.length === 1}
                                            color="error"
                                            size="small"
                                        >
                                            <DeleteIcon />
                                        </IconButton>
                                    </Grid>
                                </Grid>
                            ))}

                            <Button variant="outlined" onClick={() => addConditionToGroup(group.id)} startIcon={<AddIcon />} size="small">
                                Add Condition
                            </Button>
                        </Paper>
                    ))}

                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                        <Button variant="outlined" onClick={addQueryGroup} startIcon={<AddIcon />} size="small">
                            Add Group
                        </Button>
                    </Box>

                    {/* Query Preview - made more compact */}
                    <Box sx={{ mt: 1 }}>
                        <Typography variant="caption" color="text.secondary" gutterBottom>
                            Field Query Preview:
                        </Typography>
                        <Paper sx={{ p: 1, backgroundColor: '#f9f9f9', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {queryGroups.map((group, groupIndex) => (
                                <div key={group.id}>
                                    {groupIndex > 0 && <strong> AND </strong>}
                                    <span>(</span>
                                    {group.conditions.map((condition, conditionIndex) => (
                                        <span key={conditionIndex}>
                                            {conditionIndex > 0 && <strong> {group.logicalOperator} </strong>}
                                            {condition.not && <strong>NOT </strong>}
                                            <span>
                                                {condition.field || '[field]'} {condition.operator} &quot;
                                                {condition.value || '[value]'}&quot;
                                            </span>
                                        </span>
                                    ))}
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

FieldFiltersComponent.propTypes = {
    filterFields: PropTypes.array.isRequired,
    setFilterFields: PropTypes.func.isRequired,
    queryGroups: PropTypes.array.isRequired,
    setQueryGroups: PropTypes.func.isRequired,
    nextGroupId: PropTypes.number.isRequired,
    setNextGroupId: PropTypes.func.isRequired,
    availableFields: PropTypes.array.isRequired,
    filterOperators: PropTypes.array.isRequired,
    filterSearchMode: PropTypes.string.isRequired,
    setFilterSearchMode: PropTypes.func.isRequired
};

export default FieldFiltersComponent;
