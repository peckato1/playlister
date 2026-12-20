import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DateField from './DateField';
import StationSelect from './StationSelect';
import { PageFilter, PeriodChoice, ROLLING } from '../pageFilter';
import { DAY_FORMAT } from '../time';

// shrinking on phones; with the room of the clear button, which the field keeps also when it is hidden
const DATE_SX = { flex: '1 1 0', minWidth: 0, maxWidth: 190 }

interface Props {
  filter: PageFilter;
  firstYear?: number;  // of the first play, for the choice of years; of the first one in the database by default
  stations?: boolean;  // with the choice of the stations, not on the page of one
}

/** The years to choose, the newest first; also a chosen one from a link, which may be before the first play */
function yearsOf(firstYear: number | undefined, choice: PeriodChoice) {
  const thisYear = dayjs().year()
  const years = []
  for (let year = thisYear; year >= (firstYear ?? thisYear); year--) years.push(year)
  const chosenYear = choice.startsWith('Y') ? Number(choice.slice(1)) : null
  if (chosenYear !== null && !years.includes(chosenYear)) years.push(chosenYear)
  return years
}

/** The period and the stations of the whole page */
export default function PageFilterBar({ filter, firstYear, stations = true }: Props) {
  const { t } = useTranslation()
  const years = yearsOf(firstYear ?? (filter.earliest ? dayjs(filter.earliest).year() : undefined), filter.choice)
  const today = dayjs().format(DAY_FORMAT)
  const earliest = filter.earliest  // no day can be chosen before the oldest play in the database

  return (
    <Paper sx={{ p: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
      <TextField select size="small" label={t('filter.period')} value={filter.choice} sx={{ minWidth: 170 }}
        onChange={e => filter.setChoice(e.target.value as PeriodChoice)}>
        {ROLLING.map(period => <MenuItem key={period} value={period}>{t(`filter.rolling.${period}`)}</MenuItem>)}
        <ListSubheader>{t('filter.years')}</ListSubheader>
        {years.map(year => <MenuItem key={year} value={`Y${year}`}>{year}</MenuItem>)}
        <ListSubheader>{t('filter.other')}</ListSubheader>
        <MenuItem value="custom">{t('filter.custom')}</MenuItem>
      </TextField>
      {filter.choice === 'custom' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, maxWidth: '100%' }}>
          {/* without a day the period is open: since the first play, until today */}
          <DateField label={t('filter.from')} emptyLabel={t('filter.fromStart')} clearable
            value={filter.from} min={earliest} max={filter.to ?? today}
            onChange={day => filter.setDates(day, filter.to)} size="small" sx={DATE_SX} />
          <Typography color="text.secondary">–</Typography>
          <DateField label={t('filter.to')} emptyLabel={t('filter.toToday')} clearable
            value={filter.to} min={filter.from ?? earliest} max={today}
            onChange={day => filter.setDates(filter.from, day)} size="small" sx={DATE_SX} />
        </Box>
      )}
      {stations && <StationSelect value={filter.station} onChange={filter.setStation} size="small" />}
      <Typography variant="body2" color="text.secondary">{t('filter.showing', { period: filter.text })}</Typography>
    </Paper>
  )
}
