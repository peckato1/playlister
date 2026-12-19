import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { SiApplemusic, SiSpotify, SiYoutube } from 'react-icons/si';
import { FaDeezer } from 'react-icons/fa';
import { IconType } from 'react-icons';

interface Service {
  name: string;
  href: string;  // {query} is replaced
  icon: IconType;
}

const SERVICES: Service[] = [
  { name: 'Spotify', href: 'https://open.spotify.com/search/{query}', icon: SiSpotify },
  { name: 'YouTube', href: 'https://www.youtube.com/results?search_query={query}', icon: SiYoutube },
  { name: 'Apple Music', href: 'https://music.apple.com/search?term={query}', icon: SiApplemusic },
  { name: 'Deezer', href: 'https://www.deezer.com/search/{query}', icon: FaDeezer },
]

/** Searches for the interpret, or the track, on music services */
export default function MusicServiceLinks({ interpret, track }: { interpret: string, track?: string }) {
  const query = encodeURIComponent(interpret + (track ? ` - ${track}` : ''))

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>Listen on</Typography>
      {SERVICES.map(({ name, href, icon: Icon }) => (
        <Link
          key={name}
          href={href.replace('{query}', query)}
          target="_blank"
          rel="noopener noreferrer"
          underline="none"
          color="inherit"
          sx={{
            display: 'inline-flex', alignItems: 'center', gap: 0.75, minHeight: 36, px: 1.5,
            border: 1, borderColor: 'var(--mui-palette-divider)', borderRadius: 999, bgcolor: 'background.paper',
            fontSize: 13, fontWeight: 500, '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
          }}
        >
          <Icon aria-hidden /> {name} <span aria-hidden>↗</span>
        </Link>
      ))}
    </Box>
  )
}
