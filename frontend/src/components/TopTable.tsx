import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Loading from './Loading';

export interface Row {
  key: number;
  name: React.ReactNode;
  plays: number;
}

export default function TopTable({ title, rows, isLoading }: { title: string, rows?: Row[], isLoading: boolean }) {
  return (
    <>
      <Typography variant="h5" component="h3" sx={{ mb: 1 }}>{title}</Typography>
      {isLoading ? <Loading /> : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="right">#</TableCell>
                <TableCell>Name</TableCell>
                <TableCell align="right">Plays</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows?.length === 0 && (
                <TableRow><TableCell colSpan={3}>Nothing played in this period</TableCell></TableRow>
              )}
              {rows?.map((row, i) => (
                <TableRow key={row.key}>
                  <TableCell align="right" sx={{ width: '3em' }}>{i + 1}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{row.plays}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  )
}
