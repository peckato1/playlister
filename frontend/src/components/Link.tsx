import { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { Link as MuiLink, LinkProps } from '@mui/material';

type Props = Omit<LinkProps, 'href'> & { to: string; children: ReactNode }

/** Link within the app, in the text color unless told otherwise */
export default function Link({ to, children, color = 'inherit', ...props }: Props) {
  return (
    <MuiLink component={RouterLink} to={to} color={color} {...props}>
      {children}
    </MuiLink>
  );
}
