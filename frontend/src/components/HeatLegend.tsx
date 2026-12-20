import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import { NO_PLAYS, RAMP } from './heatScale';

/** The colors of a heatmap from no plays to the most, with a note after them */
export default function HeatLegend({ note }: { note?: string }) {
  const { t } = useTranslation()
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1, fontSize: 12, color: 'text.secondary' }}>
      <span>{t('heat.fewer')}</span>
      {[NO_PLAYS, ...RAMP].map(color => (
        <Box key={color} sx={{ width: 11, height: 11, borderRadius: '2px', bgcolor: color }} />
      ))}
      <span>{t('heat.more')}</span>
      {note && <span>· {note}</span>}
    </Box>
  )
}
