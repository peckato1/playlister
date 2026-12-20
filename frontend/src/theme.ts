import '@fontsource-variable/inter';
import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    onAir: Palette['primary'];
  }
  interface PaletteOptions {
    onAir?: PaletteOptions['primary'];
  }
}

const ink = '#15171C'
const secondaryInk = '#5B6270'
const line = '#E4E4DF'
const control = '#D6D6D0'
const accent = '#3B4FD8'

/** For the themes with the texts of the components in a language, see Localized */
export const themeOptions: Parameters<typeof createTheme>[0] = {
  cssVariables: true,
  palette: {
    primary: { main: accent, light: '#EEEEFB' },
    // red is reserved for what is on air, always shown with a label
    onAir: { main: '#D92D20', light: '#FEF0EE', dark: '#B42318', contrastText: '#FFFFFF' },
    text: { primary: ink, secondary: secondaryInk },
    background: { default: '#F5F5F2', paper: '#FFFFFF' },
    divider: line,
    action: { hover: 'rgba(21, 23, 28, 0.04)', selected: '#EEEEFB' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter Variable", Inter, system-ui, sans-serif',
    h1: { fontSize: 32, lineHeight: 1.15, fontWeight: 700, letterSpacing: '-0.02em' },
    h2: { fontSize: 17, lineHeight: 1.3, fontWeight: 600 },
    h3: { fontSize: 15, lineHeight: 1.3, fontWeight: 600 },
    subtitle1: { fontSize: 17, lineHeight: 1.3, fontWeight: 600 },
    body1: { fontSize: 15 },
    body2: { fontSize: 14 },
    caption: { fontSize: 12 },
    overline: { fontSize: 13, lineHeight: 1.4, fontWeight: 600, letterSpacing: '0.04em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'tabular-nums' },
      },
    },
    MuiPaper: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { rounded: { borderRadius: 12 } },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit', position: 'static' },
      styleOverrides: { root: { borderWidth: '0 0 1px 0' } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44, paddingInline: 16 } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          color: secondaryInk,
          paddingBlock: 6,
          paddingInline: 14,
          '&.Mui-selected': { color: ink, fontWeight: 600 },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: '#FFFFFF', '& .MuiOutlinedInput-notchedOutline': { borderColor: control } },
        // 44px high like the buttons
        input: { paddingBlock: 11 },
        inputSizeSmall: { paddingBlock: 8.5 },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: '#ECECE7', paddingBlock: 10 },
        head: { color: secondaryInk, fontWeight: 600, fontSize: 13 },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } },
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: { marginTop: 6, borderRadius: 12, boxShadow: '0 12px 32px rgba(21, 23, 28, 0.12)' },
        groupLabel: { fontSize: 12, fontWeight: 600, color: secondaryInk, lineHeight: '32px' },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600 } },
    },
  },
};
