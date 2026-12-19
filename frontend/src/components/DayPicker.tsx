import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { DAY_FORMAT } from '../time';

interface Props {
  value: string;  // YYYY-MM-DD
  onChange: (value: string) => void;
}

const stepButton = { width: 44, height: 44, border: 1, borderColor: 'var(--mui-palette-divider)', borderRadius: 2.5 }

/** A day, typed or picked in the native date field, or stepped with the buttons */
export default function DayPicker({ value, onChange }: Props) {
  const today = dayjs().format(DAY_FORMAT)
  const step = (days: number) => onChange(dayjs(value).add(days, 'day').format(DAY_FORMAT))

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <IconButton aria-label="Previous day" onClick={() => step(-1)} sx={stepButton}><ChevronLeftIcon /></IconButton>
      <TextField
        type="date"
        label="Day"
        value={value}
        onChange={e => e.target.value && onChange(e.target.value)}  // empty while typed incompletely
        slotProps={{ htmlInput: { max: today }, inputLabel: { shrink: true } }}
        sx={{ width: 170 }}
      />
      <IconButton aria-label="Next day" onClick={() => step(1)} disabled={value >= today} sx={stepButton}><ChevronRightIcon /></IconButton>
      <Button variant="outlined" color="inherit" onClick={() => onChange(today)} disabled={value === today}
        sx={{ borderColor: 'divider' }}>
        Today
      </Button>
    </Box>
  )
}
