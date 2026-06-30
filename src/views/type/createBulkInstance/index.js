/* eslint-disable jsx-a11y/label-has-associated-control */
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getTypeCSV } from 'network/lib/type';
import { useSnackbar } from 'notistack';
import CustomLoader from 'views/common/CustomLoader';
import { createBulkInstanceViaCSV } from 'network/lib/typeInstance';
import { IconDownload, IconUpload } from '@tabler/icons';
import { Button } from '@mui/material';
import cn from 'classnames';
import './style.scss';

const CreateBulkInstances = () => {
    const { enqueueSnackbar } = useSnackbar();

    const params = useParams();
    const { client, type } = params;
    const [loading, setLoading] = useState(true);
    const [csvString, setCsvString] = useState('');
    const [csvFile, setCsvFile] = useState(null);

    useEffect(() => {
        getTypeCSV(client, `${type}`)
            .then((response = {}) => {
                const { status, data } = response;
                if (status === 200) {
                    setCsvString(data);
                    setLoading(false);
                }
            })
            .catch((err) => {
                setLoading(false);
                const { data = {} } = err.response;

                enqueueSnackbar(`Error while getting type filter schema : ${data.message}`, {
                    variant: 'error'
                });
            });
    }, []);

    const onCsvUpload = (e = {}) => {
        e.preventDefault();
        const { target = {} } = e;
        if (target) {
            setCsvFile(target);
            // e.target.value = null;
        }
    };

    const uploadAndPublish = () => {
        const formData = new FormData();
        const target = csvFile;
        formData.append('csvFile', target.files[0]);
        createBulkInstanceViaCSV(client, type, formData)
            .then((res) => {
                enqueueSnackbar(`instance created succesfully.`, {
                    variant: 'success'
                });
                setCsvFile(null);
                target.value = null;
            })
            .catch((err) => {
                const { data = {} } = err.response;
                setCsvFile(null);
                target.value = null;
                enqueueSnackbar(`Error bulk insertion : ${data.message}`, {
                    variant: 'error'
                });
            });
    };

    const { files = [] } = csvFile || {};
    const { name: fileName = '' } = files[0] || {};

    if (loading) {
        return <CustomLoader message="Loading" />;
    }
    return (
        <div>
            <h2>Bulk insert page</h2>
            <div className="card download_container">
                <h2 className="heading">Download .CSV file and enter bulk data in it.</h2>
                {csvString && (
                    <a className="custom-button" id="file-download" href={csvString} download={`${type}_schema.csv`}>
                        <IconDownload /> Download
                    </a>
                )}
            </div>

            <div className="card upload_container">
                <h2 className="heading">Upload CSV File To Create Instances</h2>
                <p>
                    <span>Selected File:</span>{' '}
                    <span className={cn({ file_heading: true, is_file_selected: !!fileName })}>{fileName || 'no file selected'}</span>
                </p>
                <div>
                    <label For="file-upload" className="custom-button">
                        <IconUpload /> Upload CSV File
                    </label>
                    <input id="file-upload" type="file" accept=".csv, .xlsx" onChange={onCsvUpload} />
                    <Button onClick={uploadAndPublish} variant="contained" className="btn button2" disabled={!csvFile}>
                        create & publish bulk instances
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default CreateBulkInstances;
