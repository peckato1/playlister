import { ReactNode, useContext } from 'react';
import { Link as RouterLink } from 'react-router';
import { Link as MuiLink, LinkProps } from '@mui/material';
import { LinkSearch } from '../pageFilter';

type Props = Omit<LinkProps, 'href'> & { to: string; children: ReactNode }

/**
 * Link within the app, in the text color unless told otherwise. One to a track or interpret keeps the filter of the
 * page, if it has one, so that it shows the plays counted here.
 */
export default function Link({ to, children, color = 'inherit', ...props }: Props) {
  const search = useContext(LinkSearch)
  const target = search && /^\/(tracks|interprets)\/[^?#]*$/.test(to) ? to + search : to
  return (
    <MuiLink component={RouterLink} to={target} color={color} {...props}>
      {children}
    </MuiLink>
  );
}
