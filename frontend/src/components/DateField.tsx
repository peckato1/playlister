import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { SxProps, Theme } from '@mui/material/styles';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { DAY_FORMAT } from '../time';

interface Props {
  label: string;
  value: string | null;  // YYYY-MM-DD
  min?: string;
  max?: string;
  onChange: (day: string | null) => void;
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
}

/** A day in the app's style and the format of the language; only complete, valid days are passed on */
export default function DateField({ label, value, min, max, onChange, size = 'medium', sx }: Props) {
  const { t } = useTranslation()
  return (
    <DatePicker
      label={label}
      value={value ? dayjs(value) : null}
      minDate={min ? dayjs(min) : undefined}
      maxDate={max ? dayjs(max) : undefined}
      format={t('format.day')}
      onChange={day => {
        if (day === null) onChange(null)
        else if (day.isValid()) onChange(day.format(DAY_FORMAT))
      }}
      slotProps={{ textField: { size, sx }, toolbar: { toolbarFormat: t('format.weekdayDay') } }}
    />
  )
}
