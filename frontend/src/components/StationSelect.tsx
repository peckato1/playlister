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

/** All stations, all of a category, or one station, which are grouped by their categories; the inactive ones apart */
export default function StationSelect({ value, onChange, size = 'medium' }: Props) {
  const stations = useApi<Paginated<Station>>('/stations', { limit: 500 })
  const all = stations.data?.data ?? []
  // the stations no longer fetched are in a group of their own, they have only a history
  const active = all.filter(s => s.active)
  const groups = [
    ...CATEGORIES.map(c => ({ key: c.category, title: c.title, stations: active.filter(s => s.category === c.category) })),
    { key: 'other', title: 'Other', stations: active.filter(s => !CATEGORIES.some(c => c.category === s.category)) },
    { key: 'inactive', title: 'No longer broadcasting', stations: all.filter(s => !s.active) },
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
