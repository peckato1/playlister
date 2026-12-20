import Box from '@mui/material/Box';
import Link from './Link';
import { interpretPath, trackPath } from '../paths';

interface Props {
  track: { id?: number, name: string };
  interpret?: { id?: number, name: string };
}

/** Track name first, its interpret after it in the secondary color; links where the ids are known */
export default function TrackName({ track, interpret }: Props) {
  return (
    <>
      <Box component="span" sx={{ fontWeight: 600 }}>
        {track.id !== undefined ? <Link to={trackPath({ id: track.id, name: track.name, interpret })}>{track.name}</Link> : track.name}
      </Box>
      {interpret && (
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {' · '}
          {interpret.id !== undefined ? <Link to={interpretPath({ id: interpret.id, name: interpret.name })}>{interpret.name}</Link> : interpret.name}
        </Box>
      )}
    </>
  )
}
