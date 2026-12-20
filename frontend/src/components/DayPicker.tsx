import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DateField from './DateField';
import { DAY_FORMAT } from '../time';

interface Props {
  value: string;  // YYYY-MM-DD
  onChange: (value: string) => void;
}

const stepButton = { width: 44, height: 44, border: 1, borderColor: 'var(--mui-palette-divider)', borderRadius: 2.5 }

/** A day, typed or picked in the date field, or stepped with the buttons */
export default function DayPicker({ value, onChange }: Props) {
  const { t } = useTranslation()
  const today = dayjs().format(DAY_FORMAT)
  const step = (days: number) => onChange(dayjs(value).add(days, 'day').format(DAY_FORMAT))

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <IconButton aria-label={t('dayPicker.previous')} onClick={() => step(-1)} sx={stepButton}><ChevronLeftIcon /></IconButton>
      <DateField label={t('dayPicker.day')} value={value} max={today} sx={{ width: 170 }}
        onChange={day => day && onChange(day)} />
      <IconButton aria-label={t('dayPicker.next')} onClick={() => step(1)} disabled={value >= today} sx={stepButton}><ChevronRightIcon /></IconButton>
      <Button variant="outlined" color="inherit" onClick={() => onChange(today)} disabled={value === today}
        sx={{ borderColor: 'divider' }}>
        {t('dayPicker.today')}
      </Button>
    </Box>
  )
}
