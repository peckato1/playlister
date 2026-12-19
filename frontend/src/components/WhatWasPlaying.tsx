import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { renderTimeViewClock } from '@mui/x-date-pickers/timeViewRenderers';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import { useApiQuery } from '../hooks/useApiQuery';
import { TrackPlayed } from '../model';
import * as config from '../config';

const CONTEXT = 2 // tracks shown before and after

function Entry({ entry, current }: { entry: TrackPlayed, current: boolean }) {
  return (
    <ListItem dense sx={{ bgcolor: current ? 'action.selected' : undefined, borderRadius: 1 }}>
      <ListItemText
        primary={<>
          <Link to={`/tracks/${entry.track.id}`}>{entry.track.name}</Link>
          <Typography component="span" variant="inherit" color="text.secondary">
            {' · '}
            <Link to={`/interprets/${entry.track.interpret.id}`}>{entry.track.interpret.name}</Link>
          </Typography>
        </>}
        secondary={`started ${dayjs(entry.start).format('YYYY-MM-DD HH:mm:ss')}`}
      />
    </ListItem>
  )
}

function Result({ stationId, time }: { stationId: string, time: dayjs.Dayjs }) {
  const iso = time.toISOString()
  const before = useApiQuery({
    resource: `/stations/${stationId}/played`,
    params: { query: `start<=${iso}`, sort: '-start', limit: CONTEXT + 1 },
  })
  const after = useApiQuery({
    resource: `/stations/${stationId}/played`,
    params: { query: `start>${iso}`, sort: '+start', limit: CONTEXT },
  })

  if (before.query.isLoading || after.query.isLoading) return <Loading />

  const beforeEntries = [...(before.query.data?.data ?? []) as TrackPlayed[]].reverse()
  const afterEntries = (after.query.data?.data ?? []) as TrackPlayed[]
  const current = beforeEntries[beforeEntries.length - 1]

  if (!current && afterEntries.length === 0) {
    return <Typography color="text.secondary">No tracks recorded around this time.</Typography>
  }

  return (
    <>
      {current && dayjs(time).diff(dayjs(current.start), 'minute') > 10 && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          The last track started more than 10 minutes before, there may have been something else on air.
        </Typography>
      )}
      <List disablePadding>
        {[...beforeEntries, ...afterEntries].map(e => (
          <Entry key={`${e.start}-${e.track.id}`} entry={e} current={e === current} />
        ))}
      </List>
    </>
  )
}

export default function WhatWasPlaying({ stationId }: { stationId: string }) {
  // kept in the URL so that the result can be linked to
  const [searchParams, setSearchParams] = useSearchParams()
  const at = searchParams.get('at')
  const time = at ? dayjs(at) : null
  const setTime = (value: dayjs.Dayjs | null) => setSearchParams(params => {
    if (value?.isValid()) {
      params.set('at', value.format('YYYY-MM-DDTHH:mm'))
    } else {
      params.delete('at')
    }
    return params
  }, { replace: true })

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3, maxWidth: 800 }}>
      <Typography variant="h6" component="h3" sx={{ mb: 2 }}>What was playing at…</Typography>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <DateTimePicker
          value={time}
          onAccept={setTime}
          ampm={false}
          format="YYYY-MM-DD HH:mm"
          minDate={config.DATAGRID_MIN_DATE}
          maxDate={dayjs().endOf('day')}
          viewRenderers={{ hours: renderTimeViewClock, minutes: renderTimeViewClock }}
          slotProps={{ textField: { size: 'small' } }}
        />
      </LocalizationProvider>
      {time?.isValid() && (
        <Box sx={{ mt: 2 }}>
          <Result stationId={stationId} time={time} />
        </Box>
      )}
    </Paper>
  )
}
