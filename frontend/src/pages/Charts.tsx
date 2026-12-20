import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import StationSelect from '../components/StationSelect';
import TopLists, { PeriodToggle } from '../components/TopLists';
import { periodText, usePeriod } from '../period';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { useApi } from '../hooks/useApi';
import { Station } from '../model';
import { StationChoice, categoryText, isCategory, parseStationChoice } from '../stations';

export default function Charts() {
  const { t } = useTranslation()
  const [period, setPeriod] = usePeriod()
  const [searchParams, setSearchParams] = useSearchParams()
  const station = parseStationChoice(searchParams.get('station'))
  const stationData = useApi<Station>(`/stations/${station}`, {}, { enabled: typeof station === 'number' })
  const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
  const stationsText = typeof station === 'number' ? stationData.data?.name ?? ''
    : isCategory(station) ? lowerFirst(categoryText(station, 'all')) : t('stations.allLower')

  const setStation = (value: StationChoice) => setSearchParams(params => {
    if (value === '') params.delete('station')
    else params.set('station', String(value))
    return params
  }, { replace: true })

  return (
    <Page>
      <PageHeader
        title={t('charts.title')}
        meta={t('charts.meta', { period: periodText(period), stations: stationsText })}
        actions={<>
          <PeriodToggle value={period} onChange={setPeriod} />
          <StationSelect value={station} onChange={setStation} />
        </>}
      />
      <TopLists period={period} station={station} />
    </Page>
  )
}
