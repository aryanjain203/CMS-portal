// material-ui
import { useTheme } from '@mui/material/styles';
import { flexbox } from '@mui/system';

/**
 * if you want to use image instead of <svg> uncomment following.
 *
 * import logoDark from 'assets/images/logo-dark.svg';
 * import logo from 'assets/images/logo.svg';
 *
 */

// ==============================|| LOGO SVG ||============================== //

const Logo = () => {
    const theme = useTheme();

    return (
        /**
         * if you want to use image instead of svg uncomment following, and comment out <svg> element.
         *
         * <img src={logo} alt="Berry" width="100" />
         *
         */
        // <span style={{ height: '34px' }}>
        //     <img style={{ width: '30px' }} src="/jarvis.png" alt="Jarvis Portal" width="100" />
        //     <h4 style={{ fontSize: '24px', display: 'inline-block', marginLeft: '10px', position: 'relative', top: '5px' }}>J.A.R.V.I.S</h4>
        // </span>
        <span style={{ display: 'flex', alignItems: 'center' }}>
            <img src="https://static.toiimg.com/photo/93423015.cms" alt="Jarvis Portal" width="158" />
        </span>
    );
};

export default Logo;
