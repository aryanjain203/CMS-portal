import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import { Drawer, Grid } from '@mui/material';

// third-party
import PerfectScrollbar from 'react-perfect-scrollbar';

// project imports
import { SET_BORDER_RADIUS } from 'store/actions';
import { gridSpacing } from 'store/constant';
import OpenCloseToggler from './openCloseToggler';

const RightSideBarComponent = ({
    children,
    isFilteredInstance,
    closeSideBar,
    setCloseSideBar = () => {},
    setCloseFilterSideBar = () => {},
    setCloseSettingSideBar = () => {},
    showDiscard,
    isDiffchecker = true
}) => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const customization = useSelector((state) => state.customization);

    // drawer on/off
    const [open, setOpen] = useState(false);
    const handleDrawerToggle = () => {
        setOpen(!open);
        setCloseSideBar(open);
    };

    const handleSettingToggle = () => {
        setOpen(!open);
        setCloseSettingSideBar(false);
        setCloseFilterSideBar(true);
    };

    const handleFilterToggle = () => {
        setOpen(!open);
        setCloseSettingSideBar(true);
        setCloseFilterSideBar(false);
    };

    // state - border radius
    const [borderRadius] = useState(customization.borderRadius);

    useEffect(() => {
        dispatch({ type: SET_BORDER_RADIUS, borderRadius });
        if (closeSideBar) {
            setOpen(false);
        }
    }, [dispatch, borderRadius, closeSideBar]);

    return (
        <>
            {/* toggle button */}
            <OpenCloseToggler
                handleSettingToggle={handleSettingToggle}
                handleFilterToggle={handleFilterToggle}
                theme={theme}
                isFilteredInstance={isFilteredInstance}
                showDiscard={showDiscard}
                isDiffchecker={isDiffchecker}
            />
            <Drawer
                anchor="right"
                onClose={handleDrawerToggle}
                open={open}
                PaperProps={{
                    sx: {
                        width: 360
                    }
                }}
            >
                <PerfectScrollbar component="div">
                    <Grid container spacing={gridSpacing} sx={{ p: 3 }}>
                        {children}
                    </Grid>
                </PerfectScrollbar>
            </Drawer>
        </>
    );
};

RightSideBarComponent.propTypes = {
    closeSideBar: PropTypes.bool,
    isFilteredInstance: PropTypes.bool,
    children: PropTypes.node,
    setCloseSideBar: PropTypes.func,
    setCloseFilterSideBar: PropTypes.func,
    setCloseSettingSideBar: PropTypes.func,
    showDiscard: PropTypes.bool
};
RightSideBarComponent.defaultProps = {
    children: undefined,
    closeSideBar: false,
    isFilteredInstance: false,
    setCloseSideBar: () => {},
    setCloseFilterSideBar: () => {},
    setCloseSettingSideBar: () => {},
    showDiscard: false
};

export default RightSideBarComponent;
