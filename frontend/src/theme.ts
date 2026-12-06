import { createTheme } from '@mui/material/styles';

export const PRIMARY_GRADIENT = 'linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)';
export const SECONDARY_GRADIENT = 'linear-gradient(135deg, #64748b 0%, #94a3b8 100%)';

export interface GlassStyle {
  background: string;
  backdropFilter: string;
  border: string;
}

export const GLASS_STYLE: GlassStyle = {
  background: 'rgba(255, 255, 255, 0.7)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.3)',
};

declare module '@mui/material/styles' {
  interface Palette {
    primaryGradient: string;
    secondaryGradient: string;
    glass: GlassStyle;
  }

  interface PaletteOptions {
    primaryGradient?: string;
    secondaryGradient?: string;
    glass?: GlassStyle;
  }
}

const theme = createTheme({
  palette: {
    primary: {
      main: '#059669',
      light: '#10b981',
      dark: '#047857',
    },
    secondary: {
      main: '#64748b',
    },
    background: {
      default: '#f9fafb',
      paper: '#ffffff',
    },
    text: {
      primary: '#1f2937',
      secondary: '#6b7280',
    },
    success: {
      main: '#10b981',
    },
    warning: {
      main: '#f59e0b',
    },
    error: {
      main: '#ef4444',
    },
    info: {
      main: '#3b82f6',
    },
    primaryGradient: PRIMARY_GRADIENT,
    secondaryGradient: SECONDARY_GRADIENT,
    glass: GLASS_STYLE,
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: 'Roboto, sans-serif',
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#f9fafb',
        },
        '*': {
          transition: 'all 0.2s ease-in-out',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: 'none',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        },
      },
    },
  },
});

export default theme;
