import { useSearchParams } from 'react-router';
import StationSelect from '../components/StationSelect';
import TopLists, { PeriodToggle } from '../components/TopLists';
import { PERIODS, usePeriod } from '../period';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { useApi } from '../hooks/useApi';
import { Station } from '../model';
import { CATEGORIES, StationChoice, parseStationChoice } from '../stations';

export default function Charts() {
  const [period, setPeriod] = usePeriod()
  const [searchParams, setSearchParams] = useSearchParams()
  const station = parseStationChoice(searchParams.get('station'))
  const stationData = useApi<Station>(`/stations/${station}`, {}, { enabled: typeof station === 'number' })
  const stationsText = typeof station === 'number' ? stationData.data?.name ?? ''
    : CATEGORIES.find(c => c.category === station)?.all.replace(/^All/, 'all') ?? 'all stations'

  const setStation = (value: StationChoice) => setSearchParams(params => {
    if (value === '') params.delete('station')
    else params.set('station', String(value))
    return params
  }, { replace: true })

  return (
    <Page>
      <PageHeader
        title="Charts"
        meta={`Most played ${PERIODS[period].text} · ${stationsText}`}
        actions={<>
          <PeriodToggle value={period} onChange={setPeriod} />
          <StationSelect value={station} onChange={setStation} />
        </>}
      />
      <TopLists period={period} station={station} />
    </Page>
  )
}
