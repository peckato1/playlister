import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';

interface Props {
  status: 'music' | 'no_music' | 'unknown';
  since?: string;  // formatted time
}

/** Whether music is on air; red only for music and never without its label */
export default function OnAirBadge({ status, since }: Props) {
  const { t } = useTranslation()
  const label = t(`onAir.${status}`)
  return (
    <Box component="span" sx={{
      display: 'inline-flex', alignItems: 'center', gap: 0.75, whiteSpace: 'nowrap',
      fontSize: 12, fontWeight: 600, lineHeight: '18px', borderRadius: 999, px: 1, py: 0.25,
      color: status === 'music' ? 'onAir.dark' : 'text.secondary',
      bgcolor: status === 'music' ? 'onAir.light' : '#F0F0EC',
    }}>
      {status === 'music' && <Box component="span" aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'onAir.main' }} />}
      {label}{since && ` · ${since}`}
    </Box>
  )
}
