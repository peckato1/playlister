import { ReactNode } from 'react';
import Stack from '@mui/material/Stack';

/** Content of a page: the header, then sections with even spacing */
export default function Page({ children }: { children: ReactNode }) {
  return <Stack spacing={3}>{children}</Stack>
}
