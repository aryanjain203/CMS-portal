import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';

// const columns = [
//     { id: 'name', label: 'Name', minWidth: 170 },
//     { id: 'code', label: 'ISO\u00a0Code', minWidth: 100 },
//     {
//         id: 'population',
//         label: 'Population',
//         minWidth: 170,
//         align: 'right',
//         format: (value) => value.toLocaleString('en-US')
//     },
//     {
//         id: 'size',
//         label: 'Size\u00a0(km\u00b2)',
//         minWidth: 170,
//         align: 'right',
//         format: (value) => value.toLocaleString('en-US')
//     },
//     {
//         id: 'density',
//         label: 'Density',
//         minWidth: 170,
//         align: 'right',
//         format: (value) => value.toFixed(2)
//     }
// ];

// function createData(name, code, population, size) {
//     const density = population / size;
//     return { name, code, population, size, density };
// }

// const rows = [
//     createData('India', 'IN', 1324171354, 3287263),
//     createData('China', 'CN', 1403500365, 9596961),
//     createData('Italy', 'IT', 60483973, 301340),
//     createData('United States', 'US', 327167434, 9833520),
//     createData('Canada', 'CA', 37602103, 9984670),
//     createData('Australia', 'AU', 25475400, 7692024),
//     createData('Germany', 'DE', 83019200, 357578),
//     createData('Ireland', 'IE', 4857000, 70273),
//     createData('Mexico', 'MX', 126577691, 1972550),
//     createData('Japan', 'JP', 126317000, 377973),
//     createData('France', 'FR', 67022000, 640679),
//     createData('United Kingdom', 'GB', 67545757, 242495),
//     createData('Russia', 'RU', 146793744, 17098246),
//     createData('Nigeria', 'NG', 200962417, 923768),
//     createData('Brazil', 'BR', 210147125, 8515767)
// ];

export default function StickyHeadTable(props) {
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [columnsInfo, setColumnsInfo] = useState([]);
    const [rowsInfo, setRowsInfo] = useState(null);
    const { tableData } = props;
    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(+event.target.value);
        setPage(0);
    };
    const createColumnsData = () => {
        // eslint-disable-next-line react/prop-types
        if (tableData && tableData.length > 0) {
            const instanceDetails = tableData[0];
            const rowObject = { ...instanceDetails.j_json, ...instanceDetails.j_meta, instanceId: 'id' };
            const columns = Object.keys(rowObject).map((key, i) => ({
                id: key,
                label: key,
                minWidth: 170,
                align: i === 0 ? '' : 'right',
                format: (value) => value.toLocaleString('en-US')
            }));
            setColumnsInfo(columns);
        }
    };
    const createRowsData = () => {
        // eslint-disable-next-line react/prop-types
        if (tableData && tableData.length > 0) {
            const rows = tableData.map((instance) => ({ ...instance.j_json, ...instance.j_meta, instanceId: instance.id }));
            setRowsInfo(rows);
        }
    };

    useEffect(() => {
        // get data
        createColumnsData();
        createRowsData();
        // create columns and rows
    }, []);

    // eslint-disable-next-line react/prop-types
    if (!tableData || !(Array.isArray(tableData) && tableData.length > 0)) {
        return null;
    }

    return (
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
            <TableContainer sx={{ maxHeight: 440 }}>
                <Table stickyHeader aria-label="sticky table">
                    {columnsInfo && (
                        <TableHead>
                            <TableRow>
                                {columnsInfo.map((column) => (
                                    <TableCell
                                        key={column.id}
                                        align={column.align}
                                        sortDirection="asc"
                                        style={{ minWidth: column.minWidth }}
                                    >
                                        {column.label}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                    )}
                    {rowsInfo && (
                        <TableBody>
                            {rowsInfo.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row) => (
                                <TableRow hover role="checkbox" tabIndex={-1} key={row.code}>
                                    {columnsInfo.map((column) => {
                                        const value = row[column.id];
                                        return (
                                            <TableCell key={column.id} align={column.align}>
                                                {column.format && typeof value === 'number' ? column.format(value) : value}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    )}
                </Table>
            </TableContainer>
            {rowsInfo && (
                <TablePagination
                    rowsPerPageOptions={[10, 25, 100]}
                    component="div"
                    count={rowsInfo.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                />
            )}
        </Paper>
    );
}

StickyHeadTable.propTypes = {
    // columns : PropTypes.arrayOf(PropTypes.shape({})),
    // perPage: PropTypes.number,
    tableData: PropTypes.arrayOf(PropTypes.shape({})).isRequired
};
StickyHeadTable.defaultProps = {};
