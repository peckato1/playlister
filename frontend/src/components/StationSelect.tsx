import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useApi } from '../hooks/useApi';
import { Paginated, Station } from '../model';

interface Props {
  value: number | '';  // '' for all stations
  onChange: (value: number | '') => void;
  size?: 'small' | 'medium';
}

export default function StationSelect({ value, onChange, size = 'medium' }: Props) {
  const stations = useApi<Paginated<Station>>('/stations', { limit: 500 })

  return (
    <TextField
      select
      size={size}
      label="Station"
      value={value}
      onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      sx={{ minWidth: 220 }}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      <MenuItem value="">All stations</MenuItem>
      {stations.data?.data.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
    </TextField>
  )
}
