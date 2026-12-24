import { useTranslation } from 'react-i18next';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Page from './layout/Page';
import PageHeader from './layout/PageHeader';

/** Instead of the page of a station, interpret or track which does not exist */
export default function NotFound({ kind, title }: { kind: string, title: string }) {
  const { t } = useTranslation()
  return (
    <Page>
      <PageHeader kind={kind} title={title} />
      <Typography color="text.secondary">
        {t('errors.notFoundHint')} <Link to="/" color="primary">{t('errors.toHome')}</Link>.
      </Typography>
    </Page>
  )
}
