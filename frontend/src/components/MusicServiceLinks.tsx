import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { SiApplemusic, SiSpotify, SiYoutube } from 'react-icons/si';
import { FaDeezer } from 'react-icons/fa';
import { IconType } from 'react-icons';
import ExternalLinkChip from './ExternalLinkChip';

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
  const { t } = useTranslation()
  const query = encodeURIComponent(interpret + (track ? ` - ${track}` : ''))

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>{t('links.listenOn')}</Typography>
      {SERVICES.map(({ name, href, icon: Icon }) => (
        <ExternalLinkChip key={name} href={href.replace('{query}', query)} icon={<Icon aria-hidden />}>{name}</ExternalLinkChip>
      ))}
    </Box>
  )
}
