import { useEffect, useState } from 'react';

// material-ui
import { Grid, Button } from '@mui/material';
import { useParams, Link } from 'react-router-dom';

// project imports

import { gridSpacing } from 'store/constant';

// ==============================|| DEFAULT Client ||============================== //

const ClientDetails = () => {
    const params = useParams();
    const [isLoading, setLoading] = useState(true);
    useEffect(() => {
        setLoading(false);
    }, []);

    return (
        <Grid container spacing={gridSpacing}>
            <Grid item xs={12}>
                <div>Please select a configuration type from left navigation</div>
                {/* <p>
                    <Link to={`/${params.client}/createType`}>Create New Type</Link>
                </p>
                <p>
                    {' '}
                    current client : <b>{params.client}</b>
                </p>
                <div>Client list will be render in navigation</div>
                <p>we can show the create client at this route , or /create</p> */}
            </Grid>
        </Grid>
    );
};

export default ClientDetails;
