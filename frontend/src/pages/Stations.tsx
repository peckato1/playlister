import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from '../components/Link';
import Loading from '../components/Loading';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import Section from '../components/layout/Section';
import { isTooLong, loadError, useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Paginated, Station } from '../model';
import { stationPath } from '../paths';
import { CATEGORIES, categoryText } from '../stations';

/** A station with the links to its playlist of today and to its statistics; of an inactive one the statistics only */
function StationRow({ station }: { station: Station }) {
  const { t } = useTranslation()
  const path = stationPath(station)
  return (
    <Box component="li" sx={{
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 16px', px: 1, py: 1.25,
      borderBottom: 1, borderColor: '#F0F0EC', '&:last-of-type': { borderBottom: 0 },
    }}>
      <Typography component="span" sx={{ flex: '1 1 200px', fontSize: 15, fontWeight: 500 }}>
        <Link to={path}>{station.name}</Link>
      </Typography>
      <Box sx={{ display: 'flex', gap: 2, fontSize: 14 }}>
        {station.active && <Link to={path} color="primary" sx={{ fontWeight: 500 }}>{t('station.today')}</Link>}
        <Link to={`${path}/charts`} color="primary" sx={{ fontWeight: 500 }}>{t('station.stats')}</Link>
      </Box>
    </Box>
  )
}

export default function Stations() {
  const { t } = useTranslation()
  const stations = useApi<Paginated<Station>>('/stations', { limit: 500 })
  useDocumentTitle(t('stations.title'))
  const all = stations.data?.data ?? []
  const active = all.filter(s => s.active)

  const groups = [
    ...CATEGORIES.map(c => ({ key: c as string, title: categoryText(c, 'title'), items: active.filter(s => s.category === c) })),
    // categories the UI does not know yet
    ...[...new Set(active.map(s => s.category))]
      .filter(c => !CATEGORIES.some(g => g === c))
      .map(c => ({ key: c, title: c, items: active.filter(s => s.category === c) })),
    { key: 'inactive', title: t('inactive.title'), items: all.filter(s => !s.active) },
  ]

  return (
    <Page>
      <PageHeader
        title={t('stations.title')}
        meta={stations.data && t('count.stations', { count: active.length })}
      />
      {stations.isLoading && <Loading />}
      {!!loadError(stations) && (
        <Typography role="alert" color="text.secondary">
          {isTooLong(stations.error) ? t('errors.tooLong') : t('errors.failed')}
        </Typography>
      )}
      {groups.filter(g => g.items.length > 0).map(group => (
        <Section key={group.key} title={group.title}>
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {group.items.map(s => <StationRow key={s.id} station={s} />)}
          </Box>
        </Section>
      ))}
    </Page>
  )
}
