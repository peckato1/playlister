import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useApiQuery } from '../hooks/useApiQuery';
import { Station } from '../model';

interface Props {
  value: number | '';  // '' for all stations
  onChange: (value: number | '') => void;
}

export default function StationSelect({ value, onChange }: Props) {
  const stations = useApiQuery({ resource: '/stations', params: { limit: 500 } })

  return (
    <TextField
      select
      size="small"
      label="Station"
      value={value}
      onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      sx={{ minWidth: 240 }}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      <MenuItem value="">All stations</MenuItem>
      {(stations.query.data?.data as Station[] | undefined)?.map(s => (
        <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
      ))}
    </TextField>
  )
}
