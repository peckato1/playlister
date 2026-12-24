import { useTranslation } from 'react-i18next';
import PageFilterBar from '../components/PageFilterBar';
import TopLists from '../components/TopLists';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { LinkSearch, usePageFilter } from '../pageFilter';

export default function Charts() {
  const { t } = useTranslation()
  const filter = usePageFilter('month')
  useDocumentTitle(t('charts.title'))
  return (
    <Page>
      <PageHeader title={t('charts.title')} />
      <PageFilterBar filter={filter} />
      <LinkSearch value={filter.linkSearch()}>
        <TopLists filter={filter} />
      </LinkSearch>
    </Page>
  )
}
