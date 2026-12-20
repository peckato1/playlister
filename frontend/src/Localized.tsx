import { ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { csCZ as coreCs, enUS as coreEn } from '@mui/material/locale'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { csCZ as pickersCs, enUS as pickersEn } from '@mui/x-date-pickers/locales'
import 'dayjs/locale/en-gb'  // weeks from Monday in the English date pickers
import { currentLanguage } from './i18n'
import { themeOptions } from './theme'

/**
 * The theme and the date pickers with the texts of the components, e.g. of the pagination, in the language; all of
 * the app renders again when it changes
 */
export default function Localized({ children }: { children: ReactNode }) {
  useTranslation()
  const language = currentLanguage()
  const theme = useMemo(() => language === 'cs'
    ? createTheme(themeOptions, coreCs, pickersCs)
    : createTheme(themeOptions, coreEn, pickersEn), [language])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={language === 'cs' ? 'cs' : 'en-gb'}>
        {children}
      </LocalizationProvider>
    </ThemeProvider>
  )
}
