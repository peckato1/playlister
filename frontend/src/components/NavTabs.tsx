import { Link as RouterLink, resolvePath, useLocation, useResolvedPath } from 'react-router';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';

interface LinkTabProps {
  label?: string;
  to: string;
  value: number;
}

function LinkTab(props: LinkTabProps) {
  return (
    <Tab
      component={RouterLink}
      {...props}
    />
  );
}

const stripSlash = (path: string) => path.length > 1 ? path.replace(/\/+$/, '') : path

interface Props {
  tabs: { label: string; href: string }[];
}
export default function NavTabs(props: Props) {
  // the selected tab follows the URL, so that it is right also after opening a link or going back
  const location = useLocation()
  const base = useResolvedPath('.')
  const selected = props.tabs.findIndex(tab =>
    stripSlash(resolvePath(tab.href, base.pathname).pathname) === stripSlash(location.pathname))

  return (
    <Box sx={{ width: '100%' }}>
      <Tabs
        value={selected === -1 ? false : selected}
        role="navigation"
        centered
      >
        {props.tabs.map((tab, index) => (
          <LinkTab key={index} label={tab.label} to={tab.href} value={index} />
        ))}
      </Tabs>
    </Box>
  );
}
