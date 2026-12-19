import { useSearchParams } from 'react-router';
import StationSelect from '../components/StationSelect';
import TopLists, { PeriodToggle } from '../components/TopLists';
import { PERIODS, usePeriod } from '../period';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { useApi } from '../hooks/useApi';
import { Station } from '../model';

export default function Charts() {
  const [period, setPeriod] = usePeriod()
  const [searchParams, setSearchParams] = useSearchParams()
  const station = searchParams.get('station') ? Number(searchParams.get('station')) : ''
  const stationData = useApi<Station>(`/stations/${station}`, {}, { enabled: station !== '' })

  const setStation = (value: number | '') => setSearchParams(params => {
    if (value === '') params.delete('station')
    else params.set('station', String(value))
    return params
  }, { replace: true })

  return (
    <Page>
      <PageHeader
        title="Charts"
        meta={`Most played ${PERIODS[period].text} · ${station === '' ? 'all stations' : stationData.data?.name ?? ''}`}
        actions={<>
          <PeriodToggle value={period} onChange={setPeriod} />
          <StationSelect value={station} onChange={setStation} />
        </>}
      />
      <TopLists period={period} station={station === '' ? undefined : station} />
    </Page>
  )
}
