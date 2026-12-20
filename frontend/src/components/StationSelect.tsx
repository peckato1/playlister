import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useApi } from '../hooks/useApi';
import { Paginated, Station } from '../model';
import { CATEGORIES, StationChoice, parseStationChoice } from '../stations';

interface Props {
  value: StationChoice;
  onChange: (value: StationChoice) => void;
  size?: 'small' | 'medium';
}

/** All stations, all of a category, or one station, which are grouped by their categories */
export default function StationSelect({ value, onChange, size = 'medium' }: Props) {
  const stations = useApi<Paginated<Station>>('/stations', { limit: 500 })
  const all = stations.data?.data ?? []
  const groups = [
    ...CATEGORIES.map(c => ({ key: c.category, title: c.title, stations: all.filter(s => s.category === c.category) })),
    { key: 'other', title: 'Other', stations: all.filter(s => !CATEGORIES.some(c => c.category === s.category)) },
  ].filter(g => g.stations.length > 0)

  return (
    <TextField
      select
      size={size}
      label="Station"
      // the options are strings; the stations are known only after they load
      value={typeof value === 'number' && !all.some(s => s.id === value) ? '' : String(value)}
      onChange={e => onChange(parseStationChoice(e.target.value))}
      sx={{ minWidth: 220 }}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      <MenuItem value="">All stations</MenuItem>
      {CATEGORIES.map(c => <MenuItem key={c.category} value={c.category}>{c.all}</MenuItem>)}
      {groups.flatMap(g => [
        <ListSubheader key={`group-${g.key}`}>{g.title}</ListSubheader>,
        ...g.stations.map(s => <MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>),
      ])}
    </TextField>
  )
}
