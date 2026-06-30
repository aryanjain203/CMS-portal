import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
    Box,
    Button,
    ButtonGroup,
    TextField,
    InputAdornment,
    Popover,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    IconButton
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ImportExportIcon from '@mui/icons-material/ImportExport';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import FieldFiltersComponent from './FieldFiltersComponent';
import PropertySearchComponent from './PropertySearchComponent';
import { filterOperators, buildPropertyPath, getNestedPropertyValue, parseSchemaProperties } from '../utils';

const SearchControlsComponent = ({
    searchMode,
    setSearchMode,
    instanceList,
    setFilteredInstanceList,
    showPublishedOnly,
    publishedInstancesCache,
    checkingPublishedStatus,
    typeSchema,
    typeFilterSchema,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    sortFieldOptions
}) => {
    // Filter system state
    const [filterFields, setFilterFields] = useState([{ field: '', operator: 'contains', value: '' }]);
    const [propertySearchTerm, setPropertySearchTerm] = useState('');

    // Enhanced properties search state - updated for hierarchical structure
    const [propertyFilters, setPropertyFilters] = useState([{ propertyLevels: [''], value: '', operator: 'contains' }]);
    const [schemaProperties, setSchemaProperties] = useState([]);

    // Advanced property query builder state - updated for hierarchical structure
    const [propertyQueryGroups, setPropertyQueryGroups] = useState([
        {
            id: 1,
            logicalOperator: 'AND',
            conditions: [{ propertyLevels: [''], operator: 'contains', value: '', not: false }]
        }
    ]);
    const [nextPropertyGroupId, setNextPropertyGroupId] = useState(2);

    // Field search mode state
    const [filterSearchMode, setFilterSearchMode] = useState('simple'); // 'filter' or 'properties' for advanced search
    const [fieldSubMode, setFieldSubMode] = useState('simple'); // 'simple' or 'advanced' for field search
    // Property search sub-mode
    const [propertySubMode, setPropertySubMode] = useState('simple'); // 'simple' or 'advanced' for property search

    // Simple global table search state
    const [globalSearchTerm, setGlobalSearchTerm] = useState('');

    // Sort popover state
    const [sortAnchorEl, setSortAnchorEl] = useState(null);

    // Advanced query builder state
    const [queryGroups, setQueryGroups] = useState([
        {
            id: 1,
            logicalOperator: 'AND', // AND, OR
            conditions: [{ field: '', operator: 'contains', value: '', not: false }]
        }
    ]);
    const [nextGroupId, setNextGroupId] = useState(2);

    // Filter functions
    const applyInstanceFilter = (field, operator, value, instance) => {
        if (!field || !instance) return true;

        // Look for the field value in the same way InstanceDataGrid creates its rows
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
                return fieldValue && fieldValue !== '';
            case 'is_any_of': {
                const values = stringValue.split(',').map((v) => v.trim());
                return values.some((v) => stringFieldValue.includes(v));
            }
            default:
                return true;
        }
    };

    const applyFilters = () => {
        let filtered = [...instanceList];

        if (searchMode === 'filter' || (searchMode === 'advanced' && filterSearchMode === 'filter')) {
            if (fieldSubMode === 'simple') {
                // Apply simple field filters
                filterFields.forEach(({ field, operator, value }) => {
                    if (field && (value || operator === 'is_empty' || operator === 'is_not_empty')) {
                        filtered = filtered.filter((instance) => applyInstanceFilter(field, operator, value, instance));
                    }
                });
            } else if (fieldSubMode === 'advanced') {
                // Apply advanced field query groups
                queryGroups.forEach((group) => {
                    if (
                        group.conditions.some(
                            (condition) =>
                                condition.field &&
                                (condition.value || condition.operator === 'is_empty' || condition.operator === 'is_not_empty')
                        )
                    ) {
                        filtered = filtered.filter((instance) => {
                            const groupConditions = group.conditions
                                .filter(
                                    (condition) =>
                                        condition.field &&
                                        (condition.value || condition.operator === 'is_empty' || condition.operator === 'is_not_empty')
                                )
                                .map((condition) => {
                                    const matches = applyInstanceFilter(condition.field, condition.operator, condition.value, instance);
                                    return condition.not ? !matches : matches;
                                });

                            // Apply logical operator within the group
                            return group.logicalOperator === 'AND' ? groupConditions.every(Boolean) : groupConditions.some(Boolean);
                        });
                    }
                });
            }
        } else if (searchMode === 'properties' || (searchMode === 'advanced' && filterSearchMode === 'properties')) {
            // Handle property filtering on frontend with unlimited nesting structure
            if (propertySubMode === 'advanced') {
                // Apply advanced property query groups
                propertyQueryGroups.forEach((group) => {
                    if (group.conditions.some((condition) => buildPropertyPath(condition.propertyLevels) && condition.value)) {
                        filtered = filtered.filter((instance) => {
                            const groupConditions = group.conditions
                                .filter((condition) => buildPropertyPath(condition.propertyLevels) && condition.value)
                                .map((condition) => {
                                    const propertyPath = buildPropertyPath(condition.propertyLevels);

                                    // Check both j_json and the instance root for the property
                                    let propertyValue = getNestedPropertyValue(instance.j_json, propertyPath);
                                    if (!propertyValue) {
                                        propertyValue = getNestedPropertyValue(instance, propertyPath);
                                    }
                                    const stringValue = String(propertyValue).toLowerCase();
                                    const searchValue = String(condition.value).toLowerCase();

                                    let matches = false;
                                    switch (condition.operator) {
                                        case 'equals':
                                            matches = stringValue === searchValue;
                                            break;
                                        case 'contains':
                                            matches = stringValue.includes(searchValue);
                                            break;
                                        case 'starts_with':
                                            matches = stringValue.startsWith(searchValue);
                                            break;
                                        case 'ends_with':
                                            matches = stringValue.endsWith(searchValue);
                                            break;
                                        default:
                                            matches = stringValue.includes(searchValue);
                                    }

                                    return condition.not ? !matches : matches;
                                });

                            // Apply logical operator within the group
                            return group.logicalOperator === 'AND' ? groupConditions.every(Boolean) : groupConditions.some(Boolean);
                        });
                    }
                });
            } else if (propertySubMode === 'simple') {
                // Apply simple property filters with unlimited nesting structure
                propertyFilters.forEach((filter) => {
                    const propertyPath = buildPropertyPath(filter.propertyLevels);
                    if (propertyPath && filter.value) {
                        filtered = filtered.filter((instance) => {
                            // Check both j_json and the instance root for the property
                            let propertyValue = getNestedPropertyValue(instance.j_json, propertyPath);
                            if (!propertyValue) {
                                propertyValue = getNestedPropertyValue(instance, propertyPath);
                            }
                            const stringValue = String(propertyValue).toLowerCase();
                            const searchValue = String(filter.value).toLowerCase();

                            switch (filter.operator) {
                                case 'equals':
                                    return stringValue === searchValue;
                                case 'contains':
                                    return stringValue.includes(searchValue);
                                case 'starts_with':
                                    return stringValue.startsWith(searchValue);
                                case 'ends_with':
                                    return stringValue.endsWith(searchValue);
                                default:
                                    return stringValue.includes(searchValue);
                            }
                        });
                    }
                });
            } else if (propertySearchTerm) {
                // Legacy property search
                const searchTerm = propertySearchTerm.toLowerCase();
                filtered = filtered.filter((instance) =>
                    Object.values(instance).some((value) =>
                        String(value || '')
                            .toLowerCase()
                            .includes(searchTerm)
                    )
                );
            }
        } else if (globalSearchTerm.trim()) {
            // Simple search across all table columns
            const searchTerm = globalSearchTerm.toLowerCase();
            filtered = filtered.filter((instance) => {
                const rowData = {
                    ...instance.j_filterInfo,
                    ...instance.j_meta,
                    j_archived: instance.j_archived,
                    instanceId: instance.id,
                    id: instance.id
                };

                return Object.values(rowData).some((value) =>
                    String(value || '')
                        .toLowerCase()
                        .includes(searchTerm)
                );
            });
        }

        // Apply published-only filter if enabled
        if (showPublishedOnly) {
            filtered = filtered.filter((instance) => publishedInstancesCache.has(instance.id));
        }

        setFilteredInstanceList(filtered);
    };

    // Schema property parsing moved to utils
    const updateSchemaProperties = () => {
        if (typeSchema && typeSchema.j_json_schema) {
            const properties = parseSchemaProperties(typeSchema.j_json_schema);
            setSchemaProperties(properties);
        }
    };
    const getAvailableFields = () => {
        if (Object.keys(typeFilterSchema).length > 0) {
            return Object.keys(typeFilterSchema);
        }
        // Fallback to instance fields if filter schema is not available
        if (instanceList.length > 0) {
            const firstInstance = instanceList[0];
            if (!firstInstance) return [];

            // Get fields the same way InstanceDataGrid creates its rows
            const availableFields = new Set();

            // Add fields from j_filterInfo
            if (firstInstance.j_filterInfo) {
                Object.keys(firstInstance.j_filterInfo).forEach((key) => availableFields.add(key));
            }

            // Add fields from j_meta
            if (firstInstance.j_meta) {
                Object.keys(firstInstance.j_meta).forEach((key) => availableFields.add(key));
            }

            // Add other non-j_ prefixed fields
            Object.keys(firstInstance).forEach((key) => {
                if (!key.startsWith('j_')) {
                    availableFields.add(key);
                }
            });

            return Array.from(availableFields);
        }
        return [];
    };

    // Update schema properties when typeSchema changes
    useEffect(() => {
        updateSchemaProperties();
    }, [typeSchema]);

    // Auto-apply filters when filter fields or search mode changes
    useEffect(() => {
        if (
            instanceList.length > 0 &&
            (searchMode === 'filter' ||
                searchMode === 'properties' ||
                searchMode === 'advanced' ||
                (searchMode !== 'advanced' && globalSearchTerm.trim()))
        ) {
            applyFilters();
        } else if (!searchMode && !showPublishedOnly) {
            // Reset to show all instances when no search mode is selected and published toggle is off
            setFilteredInstanceList(instanceList);
        } else if (!searchMode && showPublishedOnly && !checkingPublishedStatus) {
            // Apply published filter when no other search mode is selected but published toggle is on
            // Show empty list if no instances are published
            const filtered = instanceList.filter((instance) => publishedInstancesCache.has(instance.id));
            setFilteredInstanceList(filtered);
        }
    }, [
        filterFields,
        propertySearchTerm,
        propertyFilters,
        propertyQueryGroups,
        searchMode,
        queryGroups,
        filterSearchMode,
        instanceList,
        fieldSubMode,
        propertySubMode,
        globalSearchTerm,
        showPublishedOnly,
        publishedInstancesCache,
        checkingPublishedStatus
    ]);

    const isSortPopoverOpen = Boolean(sortAnchorEl);

    const handleSortButtonClick = (event) => {
        setSortAnchorEl(event.currentTarget);
    };

    const handleSortPopoverClose = () => {
        setSortAnchorEl(null);
    };

    const isAdvancedSearchOpen = searchMode === 'advanced';

    const handleAdvancedSearchToggle = () => {
        // Keep interactions clean: close sort popover whenever advanced search is toggled.
        setSortAnchorEl(null);

        if (isAdvancedSearchOpen) {
            setSearchMode(null);
            return;
        }

        setSearchMode('advanced');
        if (filterSearchMode !== 'filter' && filterSearchMode !== 'properties') {
            setFilterSearchMode(typeSchema.j_hasFilters ? 'filter' : 'properties');
        }
    };

    return (
        <Box>
            {/* Search Mode Buttons */}
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    mb: 1,
                    gap: 1,
                    flexWrap: 'wrap',
                    px: { xs: 1, sm: 1.5 },
                    py: { xs: 1, sm: 1.25 },
                    borderRadius: 2.5,
                    border: '1px solid #dde4ef',
                    boxShadow: '0 6px 18px rgba(22, 33, 57, 0.08)',
                    background: 'linear-gradient(120deg, #ffffff 0%, #f7fafc 100%)'
                }}
            >
                <TextField
                    size="small"
                    placeholder="Search all columns"
                    value={globalSearchTerm}
                    onChange={(event) => {
                        setGlobalSearchTerm(event.target.value);
                        setSearchMode(null);
                    }}
                    sx={{
                        minWidth: { xs: '100%', sm: 420 },
                        flex: 1,
                        '& .MuiOutlinedInput-root': {
                            borderRadius: 999,
                            backgroundColor: '#f8fafc',
                            transition: 'all 0.2s ease',
                            '& fieldset': {
                                borderColor: '#d5deea'
                            },
                            '&:hover fieldset': {
                                borderColor: '#b9c8dc'
                            },
                            '&.Mui-focused': {
                                backgroundColor: '#fff'
                            }
                        }
                    }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        )
                    }}
                />
                <Button
                    variant={isAdvancedSearchOpen ? 'contained' : 'outlined'}
                    size="small"
                    onClick={handleAdvancedSearchToggle}
                    startIcon={<TuneIcon />}
                    sx={{
                        whiteSpace: 'nowrap',
                        borderRadius: 999,
                        px: 1.75,
                        borderColor: isAdvancedSearchOpen ? '#0f766e' : '#cdd7e6',
                        backgroundColor: isAdvancedSearchOpen ? '#0f766e' : '#fff',
                        color: isAdvancedSearchOpen ? '#fff' : '#334155',
                        '&:hover': {
                            borderColor: isAdvancedSearchOpen ? '#0d5f58' : '#b9c8dc',
                            backgroundColor: isAdvancedSearchOpen ? '#0d5f58' : '#f8fafc'
                        }
                    }}
                >
                    {isAdvancedSearchOpen ? 'Advanced Active' : 'Advanced Search'}
                </Button>
                <Button
                    variant={isSortPopoverOpen ? 'contained' : 'text'}
                    size="small"
                    startIcon={<ImportExportIcon />}
                    onClick={handleSortButtonClick}
                    sx={{
                        borderRadius: 999,
                        minWidth: 96,
                        px: 1.5,
                        color: isSortPopoverOpen ? '#fff' : '#334155',
                        backgroundColor: isSortPopoverOpen ? '#3b82f6' : '#eef2f7',
                        border: isSortPopoverOpen ? '1px solid #3b82f6' : '1px solid #d6deea',
                        '&:hover': {
                            backgroundColor: isSortPopoverOpen ? '#2563eb' : '#e3eaf3'
                        }
                    }}
                >
                    Sort
                </Button>
            </Box>

            <Popover
                open={isSortPopoverOpen}
                anchorEl={sortAnchorEl}
                onClose={handleSortPopoverClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                PaperProps={{
                    sx: {
                        mt: 0.75,
                        borderRadius: 2.5,
                        border: '1px solid #d5e0ee',
                        boxShadow: '0 14px 30px rgba(17, 37, 78, 0.14)',
                        overflow: 'hidden'
                    }
                }}
            >
                <Box
                    sx={{
                        p: 2,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1.5,
                        minWidth: 260,
                        background: 'linear-gradient(180deg, #ffffff 0%, #f5f8fc 100%)'
                    }}
                >
                    <FormControl size="small" fullWidth>
                        <InputLabel id="sort-field-label">Sort By</InputLabel>
                        <Select
                            labelId="sort-field-label"
                            value={sortField}
                            label="Sort By"
                            onChange={(event) => setSortField(event.target.value)}
                        >
                            {sortFieldOptions.map((option) => (
                                <MenuItem key={option.value} value={option.value}>
                                    {option.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <FormControl size="small" fullWidth>
                        <InputLabel id="sort-order-label">Order</InputLabel>
                        <Select
                            labelId="sort-order-label"
                            value={sortOrder}
                            label="Order"
                            onChange={(event) => setSortOrder(event.target.value)}
                        >
                            <MenuItem value="desc">Descending</MenuItem>
                            <MenuItem value="asc">Ascending</MenuItem>
                        </Select>
                    </FormControl>
                </Box>
            </Popover>

            {/* Advanced Controls */}
            {isAdvancedSearchOpen && (
                <Box
                    sx={{
                        mb: 1,
                        mt: 1,
                        p: 1.5,
                        borderRadius: 2.5,
                        border: '1px solid #d6dfeb',
                        background: 'linear-gradient(90deg, #f7fafc 0%, #eef4fb 100%)',
                        boxShadow: '0 4px 12px rgba(17, 37, 78, 0.06)',
                        position: 'relative'
                    }}
                >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25, gap: 1 }}>
                        <ButtonGroup
                            variant="outlined"
                            size="small"
                            aria-label="search mode toggle"
                            sx={{
                                '& .MuiButton-root': {
                                    borderRadius: 1.5,
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    borderColor: '#cdd7e6'
                                }
                            }}
                        >
                            {typeSchema.j_hasFilters && (
                                <Button
                                    variant={filterSearchMode === 'filter' ? 'contained' : 'outlined'}
                                    onClick={() => setFilterSearchMode('filter')}
                                    startIcon={<FilterListIcon />}
                                    size="small"
                                >
                                    Search by Filters
                                </Button>
                            )}
                            <Button
                                variant={filterSearchMode === 'properties' ? 'contained' : 'outlined'}
                                onClick={() => setFilterSearchMode('properties')}
                                startIcon={<SearchIcon />}
                                size="small"
                            >
                                Search by Properties
                            </Button>
                        </ButtonGroup>

                        <IconButton
                            onClick={() => setSearchMode(null)}
                            size="small"
                            aria-label="Close advanced search"
                            sx={{
                                backgroundColor: '#fff',
                                border: '1px solid #d7e2f0',
                                '&:hover': {
                                    backgroundColor: '#f8fafc'
                                }
                            }}
                        >
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>

                    {filterSearchMode === 'filter' && (
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 2.5,
                                border: '1px solid #d7deea',
                                background: 'linear-gradient(180deg, #ffffff 0%, #f8fafd 100%)'
                            }}
                        >
                            <FieldFiltersComponent
                                filterFields={filterFields}
                                setFilterFields={setFilterFields}
                                queryGroups={queryGroups}
                                setQueryGroups={setQueryGroups}
                                nextGroupId={nextGroupId}
                                setNextGroupId={setNextGroupId}
                                availableFields={getAvailableFields()}
                                filterOperators={filterOperators}
                                filterSearchMode="simple"
                                setFilterSearchMode={() => {}}
                            />
                        </Box>
                    )}

                    {filterSearchMode === 'properties' && (
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 2.5,
                                border: '1px solid #d7deea',
                                background: 'linear-gradient(180deg, #ffffff 0%, #f8fafd 100%)'
                            }}
                        >
                            <PropertySearchComponent
                                propertyFilters={propertyFilters}
                                setPropertyFilters={setPropertyFilters}
                                propertyQueryGroups={propertyQueryGroups}
                                setPropertyQueryGroups={setPropertyQueryGroups}
                                nextPropertyGroupId={nextPropertyGroupId}
                                setNextPropertyGroupId={setNextPropertyGroupId}
                                schemaProperties={schemaProperties}
                            />
                        </Box>
                    )}
                </Box>
            )}
        </Box>
    );
};

SearchControlsComponent.propTypes = {
    searchMode: PropTypes.string,
    setSearchMode: PropTypes.func.isRequired,
    instanceList: PropTypes.array.isRequired,
    setFilteredInstanceList: PropTypes.func.isRequired,
    showPublishedOnly: PropTypes.bool.isRequired,
    publishedInstancesCache: PropTypes.instanceOf(Set).isRequired,
    checkingPublishedStatus: PropTypes.bool.isRequired,
    typeSchema: PropTypes.object.isRequired,
    typeFilterSchema: PropTypes.object.isRequired,
    sortField: PropTypes.string.isRequired,
    setSortField: PropTypes.func.isRequired,
    sortOrder: PropTypes.string.isRequired,
    setSortOrder: PropTypes.func.isRequired,
    sortFieldOptions: PropTypes.arrayOf(
        PropTypes.shape({
            value: PropTypes.string.isRequired,
            label: PropTypes.string.isRequired
        })
    ).isRequired
};

export default SearchControlsComponent;
