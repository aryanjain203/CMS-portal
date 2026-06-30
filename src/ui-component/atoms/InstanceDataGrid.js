import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { DataGrid, gridPageSelector, useGridApiContext, useGridSelector, GridToolbar } from '@mui/x-data-grid';
import Pagination from '@mui/material/Pagination';
import './InstanceDataGrid.scss';
import { Box, Chip } from '@mui/material';

import { useNavigate } from 'react-router-dom';
import _startCase from 'lodash.startcase';
import { useDispatch, useSelector } from 'react-redux';
import { SET_CURRENT_PAGE } from 'store/actions';

const initialColumns = [
    {
        field: 'displayName',
        headerName: 'Display Name',
        width: 250,
        minWidth: 200,
        sortable: true,
        disableColumnMenu: true,
        renderCell: (params) => (
            <Box
                sx={{
                    fontWeight: 500,
                    color: '#1976d2',
                    cursor: 'pointer',
                    width: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    '&:hover': {
                        textDecoration: 'underline',
                        color: '#1565c0'
                    }
                }}
            >
                {params.value || 'N/A'}
            </Box>
        )
    },
    {
        field: 'description',
        headerName: 'Description',
        width: 300,
        minWidth: 250,
        sortable: true,
        disableColumnMenu: true,
        renderCell: (params) => (
            <Box
                sx={{
                    color: '#666666',
                    width: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                }}
            >
                {params.value || 'No description'}
            </Box>
        )
    },
    {
        field: 'isActive',
        headerName: 'Status',
        width: 120,
        minWidth: 100,
        sortable: true,
        disableColumnMenu: true,
        align: 'center',
        headerAlign: 'center',
        renderCell: (params) => (
            <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                <Chip
                    label={params.value ? 'Active' : 'Inactive'}
                    color={params.value ? 'success' : 'default'}
                    size="small"
                    variant="filled"
                    sx={{
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        height: '24px',
                        minWidth: '70px',
                        '& .MuiChip-label': {
                            paddingX: '8px'
                        }
                    }}
                />
            </Box>
        )
    }
];

export default function InstanceDataGrid(props) {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { currentPage = 0 } = useSelector((state) => state.customization);

    const [columnsInfo, setColumnsInfo] = useState([]);
    const [rowsInfo, setRowsInfo] = useState([]);
    const {
        tableData,
        pageSize,
        rowsPerPageOptions,
        client,
        type,
        typeFilterSchema,
        enableBulkSelection = false,
        onSelectionChange
    } = props;

    const createFilterColumnsData = (filterSchema) => {
        const instanceFilterKeys = Object.keys(filterSchema).filter((item) => item !== 'instance' && item !== 'j_filterInstanceHash');

        if (instanceFilterKeys && instanceFilterKeys.length > 0) {
            const columns = instanceFilterKeys.map((key) => ({
                field: key,
                headerName: _startCase(key),
                width: 180,
                minWidth: 150,
                sortable: true,
                disableColumnMenu: true,
                renderCell: (params) => (
                    <Box
                        sx={{
                            width: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: '#333333'
                        }}
                    >
                        {params.value || '-'}
                    </Box>
                )
            }));
            setColumnsInfo([...initialColumns, ...columns]);
        } else {
            setColumnsInfo(initialColumns);
        }
    };
    const createRowsData = (data) => {
        if (data && data.length > 0) {
            const rows = data.map((instance) => ({
                ...instance.j_filterInfo,
                ...instance.j_meta,
                j_archived: instance.j_archived,
                instanceId: instance.id,
                id: instance.id
            }));
            setRowsInfo(rows);
        }
    };

    useEffect(() => {
        createFilterColumnsData(typeFilterSchema);
        createRowsData(tableData);
    }, [tableData, typeFilterSchema, type]);

    function CustomPagination() {
        const apiRef = useGridApiContext();
        const page = useGridSelector(apiRef, gridPageSelector);

        useEffect(() => {
            apiRef.current.setPage(currentPage);
        }, []);

        const handlePageChange = (event, value) => {
            const page = value - 1;
            dispatch({ type: SET_CURRENT_PAGE, currentPage: page });
            apiRef.current.setPage(page);
        };

        return (
            <Pagination
                color="primary"
                shape="rounded"
                count={Math.ceil(rowsInfo.length / pageSize)}
                page={page + 1}
                onChange={handlePageChange}
            />
        );
    }

    if (!tableData || !(Array.isArray(tableData) && tableData.length > 0)) {
        return null;
    }

    return (
        <Box
            sx={{
                height: 500,
                width: '100%',
                overflow: 'hidden',
                '& .MuiDataGrid-root': {
                    border: 'none',
                    backgroundColor: 'background.paper',
                    minWidth: '100%'
                }
            }}
        >
            <DataGrid
                onCellClick={(params, event) => {
                    if (enableBulkSelection && event.target.type === 'checkbox') {
                        return;
                    }
                    event.defaultMuiPrevented = true;
                    if (event.metaKey) {
                        window.open(`/${client}/${type}/${params.id}`, '_blank');
                    } else {
                        navigate(`/${client}/${type}/${params.id}`);
                    }
                }}
                rows={rowsInfo}
                columns={columnsInfo}
                pageSize={pageSize}
                rowsPerPageOptions={[rowsPerPageOptions]}
                getRowClassName={(param) => (param.row.j_archived === 'true' ? 'archived_item' : '')}
                checkboxSelection={enableBulkSelection}
                disableSelectionOnClick={enableBulkSelection}
                onSelectionModelChange={(selectionModel) => {
                    if (enableBulkSelection && onSelectionChange) {
                        onSelectionChange(selectionModel);
                    }
                }}
                components={{
                    Pagination: CustomPagination
                }}
                componentsProps={{
                    toolbar: {
                        showQuickFilter: true,
                        quickFilterProps: { debounceMs: 500 }
                    }
                }}
                sx={{
                    // Root styles
                    height: '100%',
                    width: '100%',
                    minWidth: '800px', // Ensure minimum width for horizontal scrolling
                    border: 'none',
                    fontSize: '0.875rem',
                    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',

                    // Remove all default borders and separators
                    '& .MuiDataGrid-columnSeparator': {
                        display: 'none'
                    },
                    '& .MuiDataGrid-menuIcon': {
                        display: 'none !important'
                    },
                    '& .MuiDataGrid-menuIconButton': {
                        display: 'none !important'
                    },

                    // Header styling
                    '& .MuiDataGrid-columnHeaders': {
                        backgroundColor: '#f5f5f5',
                        borderBottom: '2px solid #e0e0e0',
                        minHeight: '56px !important',
                        maxHeight: '56px !important',
                        lineHeight: '56px'
                    },
                    '& .MuiDataGrid-columnHeader': {
                        padding: '0 16px',
                        borderRight: '1px solid #e0e0e0',
                        '&:focus': {
                            outline: 'none'
                        },
                        '&:focus-within': {
                            outline: 'none'
                        }
                    },
                    '& .MuiDataGrid-columnHeaderTitle': {
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        color: '#333333',
                        lineHeight: '1.43'
                    },

                    // Checkbox column specific styling
                    '& .MuiDataGrid-columnHeaderCheckbox': {
                        padding: '0 8px',
                        width: '58px',
                        minWidth: '58px !important',
                        maxWidth: '58px !important',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRight: '1px solid #e0e0e0',
                        '& .MuiCheckbox-root': {
                            padding: '4px'
                        }
                    },

                    // Row styling
                    '& .MuiDataGrid-row': {
                        backgroundColor: '#ffffff',
                        minHeight: '52px !important',
                        maxHeight: '52px !important',
                        borderBottom: '1px solid #f0f0f0',
                        '&:hover': {
                            backgroundColor: '#f8f9fa',
                            cursor: 'pointer'
                        },
                        '&.Mui-selected': {
                            backgroundColor: '#e3f2fd',
                            '&:hover': {
                                backgroundColor: '#bbdefb'
                            }
                        }
                    },

                    // Cell styling
                    '& .MuiDataGrid-cell': {
                        padding: '0 16px',
                        borderRight: '1px solid #f0f0f0',
                        borderBottom: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        lineHeight: '1.43',
                        '&:focus': {
                            outline: 'none'
                        },
                        '&:focus-within': {
                            outline: 'none'
                        }
                    },

                    // Checkbox cell specific styling
                    '& .MuiDataGrid-cellCheckbox': {
                        padding: '0 8px',
                        width: '58px',
                        minWidth: '58px !important',
                        maxWidth: '58px !important',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRight: '1px solid #f0f0f0',
                        '& .MuiCheckbox-root': {
                            padding: '4px'
                        }
                    },

                    // Archived item styling
                    '& .archived_item': {
                        backgroundColor: '#fff3e0',
                        '&:hover': {
                            backgroundColor: '#ffe0b2'
                        },
                        '& .MuiDataGrid-cell': {
                            color: '#ef6c00',
                            opacity: 0.8
                        }
                    },

                    // Footer styling
                    '& .MuiDataGrid-footerContainer': {
                        backgroundColor: '#f5f5f5',
                        borderTop: '2px solid #e0e0e0',
                        minHeight: '52px'
                    },

                    // Virtual scroller
                    '& .MuiDataGrid-virtualScroller': {
                        backgroundColor: '#ffffff',
                        overflowX: 'auto'
                    },
                    '& .MuiDataGrid-virtualScrollerContent': {
                        overflowX: 'auto'
                    },
                    '& .MuiDataGrid-virtualScrollerRenderZone': {
                        overflowX: 'auto'
                    },

                    // Toolbar styling
                    '& .MuiDataGrid-toolbarContainer': {
                        backgroundColor: '#ffffff',
                        borderBottom: '1px solid #e0e0e0',
                        padding: '12px 16px',
                        minHeight: '64px'
                    },

                    // Sort icon styling
                    '& .MuiDataGrid-sortIcon': {
                        opacity: 0.6,
                        color: '#666666',
                        '&.MuiDataGrid-sortIcon--active': {
                            opacity: 1,
                            color: '#1976d2'
                        }
                    },

                    // Enable horizontal scrolling
                    '& .MuiDataGrid-main': {
                        overflowX: 'auto'
                    },
                    '& .MuiDataGrid-viewport': {
                        overflowX: 'auto'
                    },

                    // Custom scrollbar styling for better UI
                    '& .MuiDataGrid-virtualScroller::-webkit-scrollbar': {
                        height: '8px'
                    },
                    '& .MuiDataGrid-virtualScroller::-webkit-scrollbar-track': {
                        backgroundColor: '#f1f1f1',
                        borderRadius: '4px'
                    },
                    '& .MuiDataGrid-virtualScroller::-webkit-scrollbar-thumb': {
                        backgroundColor: '#c1c1c1',
                        borderRadius: '4px',
                        '&:hover': {
                            backgroundColor: '#a8a8a8'
                        }
                    },
                    '& .MuiDataGrid-main::-webkit-scrollbar': {
                        height: '8px'
                    },
                    '& .MuiDataGrid-main::-webkit-scrollbar-track': {
                        backgroundColor: '#f1f1f1',
                        borderRadius: '4px'
                    },
                    '& .MuiDataGrid-main::-webkit-scrollbar-thumb': {
                        backgroundColor: '#c1c1c1',
                        borderRadius: '4px',
                        '&:hover': {
                            backgroundColor: '#a8a8a8'
                        }
                    }
                }}
            />
        </Box>
    );
}

InstanceDataGrid.propTypes = {
    tableData: PropTypes.arrayOf(PropTypes.shape({})).isRequired,
    client: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    pageSize: PropTypes.number,
    rowsPerPageOptions: PropTypes.number,
    typeFilterSchema: PropTypes.object,
    enableBulkSelection: PropTypes.bool,
    onSelectionChange: PropTypes.func
};
InstanceDataGrid.defaultProps = {
    pageSize: 15,
    rowsPerPageOptions: 15,
    typeFilterSchema: {},
    enableBulkSelection: false,
    onSelectionChange: () => {}
};
