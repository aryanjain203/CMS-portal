import React from 'react';
import PropTypes from 'prop-types';
import {
    Box,
    Button,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    Typography,
    IconButton,
    ButtonGroup,
    Paper,
    Chip,
    FormControlLabel,
    Switch,
    Grid
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import _startCase from 'lodash.startcase';

const TableColumnSearchComponent = ({
    columnFilters,
    setColumnFilters,
    columnQueryGroups,
    setColumnQueryGroups,
    nextColumnGroupId,
    setNextColumnGroupId,
    availableColumns,
    filterOperators,
    onResetFilters,
    columnSearchMode,
    setColumnSearchMode
}) => {
    // Simple column search functions
    const addColumnFilter = () => {
        setColumnFilters([...columnFilters, { column: '', operator: 'contains', value: '' }]);
    };

    const removeColumnFilter = (index) => {
        if (columnFilters.length > 1) {
            setColumnFilters(columnFilters.filter((_, i) => i !== index));
        }
    };

    const updateColumnFilter = (index, field, value) => {
        setColumnFilters(columnFilters.map((filter, i) => (i === index ? { ...filter, [field]: value } : filter)));
    };

    // Advanced column query builder functions
    const addColumnQueryGroup = () => {
        const newGroup = {
            id: nextColumnGroupId,
            logicalOperator: 'AND',
            conditions: [{ column: '', operator: 'contains', value: '', not: false }]
        };
        setColumnQueryGroups([...columnQueryGroups, newGroup]);
        setNextColumnGroupId(nextColumnGroupId + 1);
    };

    const removeColumnQueryGroup = (groupId) => {
        if (columnQueryGroups.length > 1) {
            setColumnQueryGroups(columnQueryGroups.filter((group) => group.id !== groupId));
        }
    };

    const updateColumnQueryGroup = (groupId, property, value) => {
        setColumnQueryGroups(columnQueryGroups.map((group) => (group.id === groupId ? { ...group, [property]: value } : group)));
    };

    const addConditionToColumnGroup = (groupId) => {
        setColumnQueryGroups(
            columnQueryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: [...group.conditions, { column: '', operator: 'contains', value: '', not: false }]
                      }
                    : group
            )
        );
    };

    const removeConditionFromColumnGroup = (groupId, conditionIndex) => {
        setColumnQueryGroups(
            columnQueryGroups.map((group) =>
                group.id === groupId
                    ? {
                          ...group,
                          conditions: group.conditions.filter((_, index) => index !== conditionIndex)
                      }
                    : group
            )
        );
    };

    const updateConditionInColumnGroup = (groupId, conditionIndex, property, value) => {
        setColumnQueryGroups(
            columnQueryGroups.map((group) =>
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
            {/* Header and Toggle */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'medium' }}>
                    Search by Table Columns
                </Typography>
                <ButtonGroup variant="outlined" size="small">
                    <Button
                        variant={columnSearchMode === 'simple' ? 'contained' : 'outlined'}
                        onClick={() => setColumnSearchMode('simple')}
                        size="small"
                    >
                        Simple Search
                    </Button>
                    <Button
                        variant={columnSearchMode === 'advanced' ? 'contained' : 'outlined'}
                        onClick={() => setColumnSearchMode('advanced')}
                        size="small"
                    >
                        Advanced Search
                    </Button>
                </ButtonGroup>
            </Box>

            {/* Simple Column Search */}
            {columnSearchMode === 'simple' && (
                <Box>
                    {columnFilters.map((filter, index) => (
                        <Grid container spacing={1} key={index} sx={{ mb: 1, alignItems: 'center' }}>
                            <Grid item xs={12} sm={4} md={3}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Column</InputLabel>
                                    <Select
                                        value={filter.column}
                                        label="Column"
                                        onChange={(e) => updateColumnFilter(index, 'column', e.target.value)}
                                    >
                                        {availableColumns.map((column) => (
                                            <MenuItem key={column.field} value={column.field}>
                                                {column.headerName}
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
                                        onChange={(e) => updateColumnFilter(index, 'operator', e.target.value)}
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
                                        onChange={(e) => updateColumnFilter(index, 'value', e.target.value)}
                                        fullWidth
                                        size="small"
                                        placeholder={filter.operator === 'is_any_of' ? 'value1, value2, value3' : 'Enter value'}
                                    />
                                </Grid>
                            )}

                            <Grid item xs={12} sm={1} md={1}>
                                <IconButton
                                    onClick={() => removeColumnFilter(index)}
                                    disabled={columnFilters.length === 1}
                                    color="error"
                                    size="small"
                                    sx={{ ml: 1 }}
                                >
                                    <DeleteIcon />
                                </IconButton>
                            </Grid>
                        </Grid>
                    ))}

                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                        <Button variant="outlined" onClick={addColumnFilter} startIcon={<AddIcon />} size="small">
                            Add Filter
                        </Button>
                        <Button variant="contained" onClick={onResetFilters} size="small">
                            Close
                        </Button>
                    </Box>

                    {/* Active Filters Display */}
                    {columnFilters.some((f) => f.column && (f.value || f.operator === 'is_empty' || f.operator === 'is_not_empty')) && (
                        <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary" gutterBottom>
                                Active Column Filters:
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                {columnFilters.map((filter, index) => {
                                    if (
                                        filter.column &&
                                        (filter.value || filter.operator === 'is_empty' || filter.operator === 'is_not_empty')
                                    ) {
                                        const columnName =
                                            availableColumns.find((col) => col.field === filter.column)?.headerName || filter.column;
                                        return (
                                            <Chip
                                                key={index}
                                                label={`${columnName} ${filter.operator} ${filter.value || ''}`}
                                                onDelete={() => removeColumnFilter(index)}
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

            {/* Advanced Column Query Builder */}
            {columnSearchMode === 'advanced' && (
                <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                        Build complex column queries with AND, OR, and NOT operators. Groups are connected with AND logic.
                    </Typography>

                    {columnQueryGroups.map((group, groupIndex) => (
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
                                        onChange={(e) => updateColumnQueryGroup(group.id, 'logicalOperator', e.target.value)}
                                    >
                                        <MenuItem value="AND">AND</MenuItem>
                                        <MenuItem value="OR">OR</MenuItem>
                                    </Select>
                                </FormControl>
                                <IconButton
                                    onClick={() => removeColumnQueryGroup(group.id)}
                                    disabled={columnQueryGroups.length === 1}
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
                                                        updateConditionInColumnGroup(group.id, conditionIndex, 'not', e.target.checked)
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
                                            <InputLabel>Column</InputLabel>
                                            <Select
                                                value={condition.column}
                                                label="Column"
                                                onChange={(e) =>
                                                    updateConditionInColumnGroup(group.id, conditionIndex, 'column', e.target.value)
                                                }
                                            >
                                                {availableColumns.map((column) => (
                                                    <MenuItem key={column.field} value={column.field}>
                                                        {column.headerName}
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
                                                    updateConditionInColumnGroup(group.id, conditionIndex, 'operator', e.target.value)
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
                                                onChange={(e) =>
                                                    updateConditionInColumnGroup(group.id, conditionIndex, 'value', e.target.value)
                                                }
                                                fullWidth
                                                size="small"
                                                placeholder={condition.operator === 'is_any_of' ? 'value1, value2, value3' : 'Enter value'}
                                            />
                                        </Grid>
                                    )}

                                    <Grid item xs={12} sm={1} md={1}>
                                        <IconButton
                                            onClick={() => removeConditionFromColumnGroup(group.id, conditionIndex)}
                                            disabled={group.conditions.length === 1}
                                            color="error"
                                            size="small"
                                        >
                                            <DeleteIcon />
                                        </IconButton>
                                    </Grid>
                                </Grid>
                            ))}

                            <Button
                                variant="outlined"
                                onClick={() => addConditionToColumnGroup(group.id)}
                                startIcon={<AddIcon />}
                                size="small"
                            >
                                Add Condition
                            </Button>
                        </Paper>
                    ))}

                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                        <Button variant="outlined" onClick={addColumnQueryGroup} startIcon={<AddIcon />} size="small">
                            Add Group
                        </Button>
                        <Button variant="contained" onClick={onResetFilters} size="small">
                            Close
                        </Button>
                    </Box>

                    {/* Query Preview */}
                    <Box sx={{ mt: 1 }}>
                        <Typography variant="caption" color="text.secondary" gutterBottom>
                            Column Query Preview:
                        </Typography>
                        <Paper sx={{ p: 1, backgroundColor: '#f9f9f9', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {columnQueryGroups.map((group, groupIndex) => (
                                <div key={group.id}>
                                    {groupIndex > 0 && <strong> AND </strong>}
                                    <span>(</span>
                                    {group.conditions.map((condition, conditionIndex) => (
                                        <span key={conditionIndex}>
                                            {conditionIndex > 0 && <strong> {group.logicalOperator} </strong>}
                                            {condition.not && <strong>NOT </strong>}
                                            <span>
                                                {availableColumns.find((col) => col.field === condition.column)?.headerName ||
                                                    condition.column ||
                                                    '[column]'}{' '}
                                                {condition.operator} &quot;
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

TableColumnSearchComponent.propTypes = {
    columnFilters: PropTypes.array.isRequired,
    setColumnFilters: PropTypes.func.isRequired,
    columnQueryGroups: PropTypes.array.isRequired,
    setColumnQueryGroups: PropTypes.func.isRequired,
    nextColumnGroupId: PropTypes.number.isRequired,
    setNextColumnGroupId: PropTypes.func.isRequired,
    availableColumns: PropTypes.array.isRequired,
    filterOperators: PropTypes.array.isRequired,
    onResetFilters: PropTypes.func.isRequired,
    columnSearchMode: PropTypes.string.isRequired,
    setColumnSearchMode: PropTypes.func.isRequired
};

export default TableColumnSearchComponent;
