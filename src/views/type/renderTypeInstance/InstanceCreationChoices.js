import { useSnackbar } from 'notistack';
import { useEffect, useState } from 'react';
import { FileCopy } from '@material-ui/icons';
import { Button, Card, CardContent } from '@mui/material';
import PropTypes from 'prop-types';

import { getTypeInstanceByFilters } from 'network/lib/typeInstance';
import SubCard from 'ui-component/cards/SubCard';
import './InstanceCreationChoices.scss';
import InstanceListDropdown from './InstanceListDropdown';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import { Link, useParams } from 'react-router-dom';

const InstanceCreationChoices = ({ setCreationChoiceAndSelectedInstance }) => {
    const { client, type } = useParams();
    const { enqueueSnackbar } = useSnackbar();
    const [instanceList, setInstanceList] = useState([]);
    const onChoiceSelect = (typeInstance, choice) => {
        setCreationChoiceAndSelectedInstance({ choice, typeInstance });
    };

    useEffect(() => {
        getTypeInstanceByFilters(client, type, { search_in_self: true })
            .then(({ data: instancesData }) => {
                setInstanceList(instancesData);
                if (instancesData.length < 1) {
                    onChoiceSelect({}, 'blank');
                }
            })
            .catch((err) => {
                const { data = {} } = err.response;
                enqueueSnackbar(`Error while getting type : ${data.message}`, {
                    variant: 'error',
                    preventDuplicate: true
                });
            });
    }, [client, enqueueSnackbar, type]);

    return (
        <div className="creationChoice__container">
            <div className="backToPage__container">
                <Link
                    // eslint-disable-next-line no-unused-vars
                    to={`/${client}/${type}`}
                    clLinkssName="backToPage"
                >
                    <ArrowBackOutlinedIcon />
                </Link>
                <h4 className="creationChoice__pageTitle">{`Create Instance for ${type.toLocaleUpperCase()} Config Type`}</h4>
            </div>

            <SubCard title="Choose Instance Creation Method">
                <Card variant="outlined">
                    <CardContent>
                        <div className="creationChoice__choice-box">
                            <span className="creationChoice__label">Create Blank</span>
                            <Button onClick={() => onChoiceSelect({}, 'blank')} variant="outlined" startIcon={<FileCopy />} />
                        </div>

                        {instanceList.length >= 1 && (
                            <>
                                <div className="creationChoice__choice-box">
                                    <span className="creationChoice__label">Copy From An Instance</span>
                                    <InstanceListDropdown
                                        instanceList={instanceList}
                                        onChange={(selectedInstance) => onChoiceSelect(selectedInstance, 'copy')}
                                    />
                                </div>
                                <div className="creationChoice__choice-box">
                                    <span className="creationChoice__label">Inherit from an instance</span>
                                    <InstanceListDropdown
                                        instanceList={instanceList}
                                        onChange={(selectedInstance) => onChoiceSelect(selectedInstance, 'inherit')}
                                    />
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </SubCard>
        </div>
    );
};

InstanceCreationChoices.propTypes = {
    setCreationChoiceAndSelectedInstance: PropTypes.func
};
InstanceCreationChoices.defaultProps = {
    setCreationChoiceAndSelectedInstance: () => {}
};

export default InstanceCreationChoices;
