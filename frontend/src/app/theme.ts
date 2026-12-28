import { createTheme } from '@mui/material/styles';
import { zhTW } from '@mui/material/locale';

const BLUE = '#1b4b9b';
const RED = '#d0342c';

/** 航空信封的紅藍斜紋，用於頁面頂端與登入頁。 */
export const airmailStripes = `repeating-linear-gradient(135deg, ${RED} 0 14px, #fff 14px 28px, ${BLUE} 28px 42px, #fff 42px 56px)`;

export const theme = createTheme(
  {
    palette: {
      primary: { main: BLUE },
      secondary: { main: RED },
      error: { main: '#b3261e' },
      warning: { main: '#8a5300' },
      success: { main: '#1d6b45' },
      text: { primary: '#17233a', secondary: '#54607a' },
      background: { default: '#ffffff', paper: '#ffffff' },
      divider: '#d5dbe6',
    },
    shape: { borderRadius: 6 },
    typography: {
      fontFamily:
        '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif',
      h1: {
        fontSize: 'clamp(1.75rem, 1.4rem + 1.5vw, 2.25rem)',
        fontWeight: 700,
        lineHeight: 1.25,
      },
      h2: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.4 },
      button: { fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiTextField: { defaultProps: { fullWidth: true } },
    },
  },
  zhTW,
);
