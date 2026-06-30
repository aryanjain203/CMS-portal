import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import moment from 'moment';
import { Button, Fab } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CompareIcon from '@mui/icons-material/Compare';
import TablePagination from '@mui/material/TablePagination';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import DiscardButton from 'ui-component/moledcule/DiscardButton';
import SimpleInstanceDiffChecker from 'ui-component/moledcule/SimpleInstanceDiffChecker';
import { useParams } from 'react-router-dom';
import { RightSidebarContext } from 'ui-component/atoms/context';
import { getTypeInstanceById, getTypeInstanceByFilters } from 'network/lib/typeInstance';
import { DRAFTS, PUBLISHED } from 'utils/constants';
import IconWithTooltip from 'ui-component/moledcule/IconWithTooltip';

const headCells = [
    {
        id: 'instanceName',
        numeric: false,
        disablePadding: false,
        label: 'Instance Name'
    },
    {
        id: 'type',
        numeric: false,
        disablePadding: false,
        label: 'Type'
    },
    {
        id: 'createdAt',
        numeric: true,
        disablePadding: false,
        label: 'Created At'
    },
    {
        id: 'updatedAt',
        numeric: true,
        disablePadding: false,
        label: 'Updated At'
    },
    {
        id: 'action',
        numeric: true,
        disablePadding: false
    }
];

function DraftTableHead(props) {
    const { onSelectAllClick, numSelected, rowCount } = props;

    return (
        <TableHead>
            <TableRow>
                <TableCell padding="checkbox">
                    <Checkbox
                        indeterminate={numSelected > 0 && numSelected < rowCount}
                        checked={rowCount > 0 && numSelected === rowCount}
                        onChange={onSelectAllClick}
                        inputProps={{
                            'aria-label': 'select all desserts'
                        }}
                        sx={{
                            color: '#4055F5'
                        }}
                    />
                </TableCell>
                {headCells.map((headCell) => (
                    <TableCell
                        key={headCell.id}
                        align={headCell.numeric ? 'right' : 'left'}
                        padding={headCell.disablePadding ? 'none' : 'normal'}
                    >
                        {headCell.label}
                    </TableCell>
                ))}
            </TableRow>
        </TableHead>
    );
}

DraftTableHead.propTypes = {
    numSelected: PropTypes.number.isRequired,
    onSelectAllClick: PropTypes.func.isRequired,
    rowCount: PropTypes.number.isRequired
};

const DraftTableToolbar = (props) => {
    const { numSelected, handleBulkPublish } = props;

    return (
        <Toolbar
            sx={{
                pl: { sm: 2 },
                pr: { xs: 1, sm: 1 },
                ...(numSelected > 0 && {
                    bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity)
                })
            }}
        >
            {numSelected > 0 ? (
                <Typography sx={{ flex: '1 1 100%', color: '#000' }} variant="subtitle1" component="div">
                    {numSelected} instances got selected, to publish all of them click on &quot;publish all&quot; button
                </Typography>
            ) : (
                <Typography sx={{ flex: '1 1 100%' }} variant="h6" id="tableTitle" className="table1-heading" component="div">
                    <h5>All Unpublished Instances</h5>
                </Typography>
            )}

            {numSelected > 0 && (
                <Tooltip title="Bulk Publish">
                    <IconButton onClick={() => handleBulkPublish()}>
                        <Button
                            sx={{
                                padding: '8px 12px',
                                outline: 'none',
                                border: '1px solid #4055F5',
                                lineHeight: '1',
                                '&:focus': {
                                    outline: 'none'
                                }
                            }}
                            variant="outlined"
                        >
                            Publish All
                        </Button>
                    </IconButton>
                </Tooltip>
            )}
        </Toolbar>
    );
};

DraftTableToolbar.propTypes = {
    numSelected: PropTypes.number.isRequired
};

export default function DraftTable({ tableData, handlePublish, handleBulkPublish, handleOpenInNewTab }) {
    const [selected, setSelected] = useState([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [filteredData, setFilteredData] = useState([]);
    const { client } = useParams();
    const [versionData, setVersionData] = useState({});
    const [activeVersionKey, setActiveVersionKey] = useState(null);
    const [isCompareOpen, setIsCompareOpen] = useState(false);
    const getInstanceVersions = async (type, id) => {
        const versionKey = `${type}-${id}`;
        setActiveVersionKey(versionKey);
        try {
            // Get current draft instance
            const draftInstanceResponse = await getTypeInstanceById(client, type, id, { db_env: DRAFTS });
            // Get current published instance
            const publishedInstanceResponse = await getTypeInstanceById(client, type, id, { db_env: PUBLISHED });

            // Prepare latest instances for comparison
            const latestDraft = draftInstanceResponse?.status === 200 ? draftInstanceResponse.data : null;
            const latestPublished = publishedInstanceResponse?.status === 200 ? publishedInstanceResponse.data : null;

            setVersionData((prevState) => ({
                ...prevState,
                [versionKey]: {
                    draftVersionList: latestDraft ? [latestDraft] : [],
                    publishedVersionList: latestPublished ? [latestPublished] : []
                }
            }));
            setIsCompareOpen(true);
        } catch (error) {
            console.error('Error fetching latest instances for comparison:', error);
        }
    };
    useEffect(() => {
        if (tableData && tableData.length === 0) {
            setSelected([]);
        }
    }, [tableData]);

    useEffect(() => {
        // Filter out filter rows from tableData
        const filtered = tableData?.filter((row) => !row.type?.includes('_filters')) || [];
        setFilteredData(filtered);
    }, [tableData]);

    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleSelectAllClick = (event) => {
        if (event.target.checked) {
            const newSelected = tableData
                .filter((row) => !row.type?.includes('_filters')) // Filter out filter rows
                .map((n) => ({ type: n.type, id: n.id }));
            setSelected(newSelected);
            return;
        }
        setSelected([]);
    };

    const handleClick = (event, type, id) => {
        const selectedIndex = selected.findIndex((item) => item.id === id);
        let newSelected = [];

        if (selectedIndex === -1) {
            newSelected = newSelected.concat(selected, { type, id });
        } else if (selectedIndex === 0) {
            newSelected = newSelected.concat(selected.slice(1));
        } else if (selectedIndex === selected.length - 1) {
            newSelected = newSelected.concat(selected.slice(0, -1));
        } else if (selectedIndex > 0) {
            newSelected = newSelected.concat(selected.slice(0, selectedIndex), selected.slice(selectedIndex + 1));
        }

        setSelected(newSelected);
    };

    const isSelected = (id) => selected.findIndex((item) => item.id === id) !== -1;

    // Calculate paginated data
    const paginatedData = filteredData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

    const columns = [
        {
            field: 'instanceName',
            headerName: 'Instance Name',
            width: 200,
            renderCell: (params) => params.value || '- - - - -'
        },
        {
            field: 'type',
            headerName: 'Type',
            width: 200
        },
        {
            field: 'j_createdAt',
            headerName: 'Created At',
            width: 200,
            renderCell: (params) => moment(params.value).format('DD MMM YYYY, hh:mm a')
        },
        {
            field: 'j_updatedAt',
            headerName: 'Updated At',
            width: 200,
            renderCell: (params) => moment(params.value).format('DD MMM YYYY, hh:mm a')
        },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 375,
            renderCell: (params) => (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Button
                        sx={{
                            padding: '8px 12px',
                            outline: 'none',
                            border: '1px solid #4055F5',
                            lineHeight: '1',
                            '&:focus': {
                                outline: 'none'
                            }
                        }}
                        variant="outlined"
                        onClick={() => handlePublish({ type: params.row.type, id: params.row.id })}
                    >
                        Publish
                    </Button>
                    <Box sx={{ marginTop: '20px', transform: 'scale(0.8)' }}>
                        <DiscardButton client={client} type={params.row.type} id={params.row.id} />
                    </Box>
                    <Box sx={{ transform: 'scale(0.8)' }}>
                        <Tooltip title="Compare instance versions">
                            <Fab
                                component="div"
                                onClick={() => getInstanceVersions(params.row.type, params.row.id)}
                                size="medium"
                                variant="circular"
                                color="secondary"
                                sx={{
                                    background: '#4055F5',
                                    '&:hover': {
                                        background: '#4055F5'
                                    }
                                }}
                            >
                                <IconButton size="large" disableRipple>
                                    <CompareIcon sx={{ color: '#fff' }} />
                                </IconButton>
                            </Fab>
                        </Tooltip>
                    </Box>
                    <Tooltip title="Open instance in new tab">
                        <OpenInNewIcon
                            sx={{
                                color: '#4055F5',
                                verticalAlign: 'middle',
                                cursor: 'pointer'
                            }}
                            onClick={() => handleOpenInNewTab(params.row.type, params.row.id)}
                        />
                    </Tooltip>
                </Box>
            )
        }
    ];

    return (
        <>
            <Typography
                variant="h6"
                sx={{
                    marginBottom: 2,
                    fontWeight: 'bold',
                    fontSize: '1.1rem',
                    color: '#333',
                    padding: '10px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '8px',
                    textAlign: 'center',
                    borderLeft: '5px solid #4055F5'
                }}
            >
                This section contains instances that are saved as drafts and have not been published yet
            </Typography>

            <Box sx={{ width: '100%' }}>
                {filteredData && filteredData.length > 0 ? (
                    <Paper sx={{ width: '100%', mb: 2, overflow: 'hidden' }}>
                        <DraftTableToolbar numSelected={selected.length} handleBulkPublish={() => handleBulkPublish(selected)} />
                        <div style={{ height: '75vh', width: '100%' }}>
                            <DataGrid
                                rows={filteredData}
                                columns={columns}
                                pageSize={rowsPerPage}
                                rowsPerPageOptions={[5, 10, 25]}
                                checkboxSelection
                                disableSelectionOnClick
                                onSelectionModelChange={(newSelection) => {
                                    const selectedRows = filteredData.filter((row) => newSelection.includes(row.id));
                                    setSelected(selectedRows.map((row) => ({ type: row.type, id: row.id })));
                                }}
                                components={{
                                    Toolbar: GridToolbar
                                }}
                            />
                        </div>
                    </Paper>
                ) : (
                    <div className="no-draft">
                        <div className="inner">
                            <img src="https://static.toiimg.com/photo/100674610.cms" alt="No instance in draft" />
                            <h6>No Instance in Draft</h6>
                        </div>
                    </div>
                )}
            </Box>
            {activeVersionKey && versionData[activeVersionKey] && (
                <RightSidebarContext.Provider value={versionData[activeVersionKey]}>
                    <SimpleInstanceDiffChecker open={isCompareOpen} setOpen={setIsCompareOpen} />
                </RightSidebarContext.Provider>
            )}
        </>
    );
}
