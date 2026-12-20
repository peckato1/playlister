import { useTranslation } from 'react-i18next';
import PageFilterBar from '../components/PageFilterBar';
import TopLists from '../components/TopLists';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { usePageFilter } from '../pageFilter';

export default function Charts() {
  const { t } = useTranslation()
  const filter = usePageFilter('month')
  return (
    <Page>
      <PageHeader title={t('charts.title')} />
      <PageFilterBar filter={filter} />
      <TopLists filter={filter} />
    </Page>
  )
}
