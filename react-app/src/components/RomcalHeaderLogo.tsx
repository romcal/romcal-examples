import { styled } from '@mui/material/styles';
import { Link } from 'react-router';

import { assetUrl } from '../utils/assetUrl';

const Logo = styled('img')`
  max-height: 60px;
  padding: 35px 20px 40px;
`;

export const RomcalHeaderLogo = () => (
  <Link to="/">
    <Logo src={assetUrl('romcal-logo.png')} alt="Romcal" />
  </Link>
);
