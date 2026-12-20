import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { SxProps, Theme } from '@mui/material/styles';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { DAY_FORMAT } from '../time';

interface Props {
  label: string;
  emptyLabel?: string;  // instead of the label when there is no day, of what that means, e.g. 'To today'
  clearable?: boolean;  // with a button which takes the day away
  value: string | null;  // YYYY-MM-DD
  min?: string;
  max?: string;
  onChange: (day: string | null) => void;
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
}

/** A day in the app's style and the format of the language; only complete, valid days are passed on */
export default function DateField({ label, emptyLabel, clearable = false, value, min, max, onChange, size = 'medium', sx }: Props) {
  const { t } = useTranslation()
  return (
    <DatePicker
      label={value ? label : emptyLabel ?? label}
      value={value ? dayjs(value) : null}
      minDate={min ? dayjs(min) : undefined}
      maxDate={max ? dayjs(max) : undefined}
      format={t('format.day')}
      onChange={day => {
        if (day === null) onChange(null)
        else if (day.isValid()) onChange(day.format(DAY_FORMAT))
      }}
      slotProps={{
        textField: { size, sx },
        field: { clearable },  // a button in the field, but only when it is typed in, with a fine pointer
        clearButton: { size: 'small' },
        clearIcon: { fontSize: 'small' },
        // with a touch screen the field is only read and the day picked in a dialog, which then has a button too
        actionBar: ({ wrapperVariant }) => (clearable && wrapperVariant === 'mobile' ? { actions: ['clear', 'cancel', 'accept'] } : {}),
        toolbar: { toolbarFormat: t('format.weekdayDay') },
      }}
    />
  )
}
