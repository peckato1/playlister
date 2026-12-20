import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { formatTime, parseTime } from '../time';

interface Props {
  value: number | null;  // minutes after midnight
  onChange: (value: number | null) => void;
}

/** A typed time, applied with Enter or the button; empty clears it */
export default function TimeJump({ value, onChange }: Props) {
  const { t } = useTranslation()
  const [input, setInput] = useState(value === null ? '' : formatTime(value))
  const [invalid, setInvalid] = useState(false)

  // follow changes from outside, e.g. going back in the history
  useEffect(() => {
    setInput(value === null ? '' : formatTime(value))
    setInvalid(false)
  }, [value])

  const apply = () => {
    if (input.trim() === '') {
      setInvalid(false)
      onChange(null)
      return
    }
    const time = parseTime(input)
    setInvalid(time === null)
    if (time !== null) {
      setInput(formatTime(time))
      onChange(time)
    }
  }

  return (
    <Box component="form" noValidate sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}
      onSubmit={e => { e.preventDefault(); apply() }}>
      <TextField
        id="time-jump"
        label={t('timeJump.label')}
        placeholder="HH:MM"
        value={input}
        onChange={e => setInput(e.target.value)}
        error={invalid}
        helperText={invalid ? t('timeJump.invalid') : undefined}
        slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off', size: 6 }, inputLabel: { shrink: true } }}
        sx={{ width: 170 }}
      />
      <Button type="submit" variant="contained">{t('timeJump.go')}</Button>
    </Box>
  )
}
