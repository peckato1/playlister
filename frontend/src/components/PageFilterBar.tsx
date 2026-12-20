import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import StationSelect from './StationSelect';
import { useApi } from '../hooks/useApi';
import { PlaysSpan } from '../model';
import { PageFilter, PeriodChoice, ROLLING } from '../pageFilter';
import { DAY_FORMAT } from '../time';

interface DayPickerProps {
  label: string;
  value: string | null;  // YYYY-MM-DD
  min?: string;
  max?: string;
  onChange: (day: string | null) => void;
}

/** A day in the app's style; only complete, valid days are passed on */
function DayPicker({ label, value, min, max, onChange }: DayPickerProps) {
  return (
    <DatePicker
      label={label}
      value={value ? dayjs(value) : null}
      minDate={min ? dayjs(min) : undefined}
      maxDate={max ? dayjs(max) : undefined}
      format="D MMM YYYY"
      onChange={day => {
        if (day === null) onChange(null)
        else if (day.isValid()) onChange(day.format(DAY_FORMAT))
      }}
      slotProps={{ textField: { size: 'small', sx: { flex: '1 1 0', minWidth: 0, maxWidth: 180 } } }}
    />
  )
}

interface Props {
  filter: PageFilter;
  firstYear?: number;  // of the first play, for the choice of years
}

/** The period and the stations of the whole page of a track or interpret */
export default function PageFilterBar({ filter, firstYear }: Props) {
  const thisYear = dayjs().year()
  const years = []
  for (let year = thisYear; year >= (firstYear ?? thisYear); year--) years.push(year)
  // a year from a link may be before the first play
  const chosenYear = filter.choice.startsWith('Y') ? Number(filter.choice.slice(1)) : null
  if (chosenYear !== null && !years.includes(chosenYear)) years.push(chosenYear)
  const today = dayjs().format(DAY_FORMAT)
  // no day can be chosen before the oldest play in the database
  const span = useApi<PlaysSpan>('/stats/span')
  const earliest = span.data?.first_played ? dayjs(span.data.first_played).format(DAY_FORMAT) : undefined

  return (
    <Paper sx={{ p: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
      <TextField select size="small" label="Period" value={filter.choice} sx={{ minWidth: 170 }}
        onChange={e => filter.setChoice(e.target.value as PeriodChoice, earliest)}>
        {ROLLING.map(r => <MenuItem key={r.choice} value={r.choice}>{r.label}</MenuItem>)}
        <ListSubheader>Year</ListSubheader>
        {years.map(year => <MenuItem key={year} value={`Y${year}`}>{year}</MenuItem>)}
        <ListSubheader>Other</ListSubheader>
        <MenuItem value="custom">Custom dates…</MenuItem>
      </TextField>
      {filter.choice === 'custom' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, maxWidth: '100%' }}>
          <DayPicker label="From" value={filter.from} min={earliest} max={filter.to ?? today}
            onChange={day => filter.setDates(day, filter.to)} />
          <Typography color="text.secondary">–</Typography>
          <DayPicker label="To" value={filter.to} min={filter.from ?? earliest} max={today}
            onChange={day => filter.setDates(filter.from, day)} />
        </Box>
      )}
      <StationSelect value={filter.station} onChange={filter.setStation} size="small" />
      <Typography variant="body2" color="text.secondary">Showing plays {filter.text}</Typography>
    </Paper>
  )
}
