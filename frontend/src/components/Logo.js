import React from 'react';
import logo from '../assets/logo.png';

const Logo = ({ size = 80, style }) => (
    <img src={logo} alt="BTKIT Dwarahat logo" style={{ height: size, width: 'auto', ...style }} />
);

export default Logo;
