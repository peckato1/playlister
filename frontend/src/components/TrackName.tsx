import Box from '@mui/material/Box';
import Link from './Link';

interface Props {
  track: { id?: number, name: string };
  interpret?: { id?: number, name: string };
}

/** Track name first, its interpret after it in the secondary color; links where the ids are known */
export default function TrackName({ track, interpret }: Props) {
  return (
    <>
      <Box component="span" sx={{ fontWeight: 600 }}>
        {track.id !== undefined ? <Link to={`/tracks/${track.id}`}>{track.name}</Link> : track.name}
      </Box>
      {interpret && (
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {' · '}
          {interpret.id !== undefined ? <Link to={`/interprets/${interpret.id}`}>{interpret.name}</Link> : interpret.name}
        </Box>
      )}
    </>
  )
}
