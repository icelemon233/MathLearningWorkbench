import { App as AntdApp, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useMemo, type ReactNode } from 'react';
import { interactionPalette } from './theme';
import '@/shared/styles/controls.css';
import { useTheme } from './ThemeProvider';
const errorPalette = interactionPalette('#ff4d4f');
export default function AntTheme({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  const palette = useMemo(() => interactionPalette(color), [color]);
  return (
    <ConfigProvider
      locale={zhCN}
      button={{ autoInsertSpace: false }}
      theme={{
        token: {
          // Component accents are readable on light surfaces. The exact selected
          // color is reserved for filled primary buttons through the shared CSS vars.
          colorPrimary: palette.accent,
          colorPrimaryHover: palette.accentHover,
          colorPrimaryActive: palette.accentActive,
          colorPrimaryText: palette.accent,
          colorPrimaryTextHover: palette.accentHover,
          colorPrimaryTextActive: palette.accentActive,
          colorPrimaryBg: palette.background,
          colorPrimaryBgHover: palette.backgroundHover,
          colorPrimaryBorder: palette.accent,
          colorPrimaryBorderHover: palette.accentHover,
          colorLink: palette.accent,
          colorLinkHover: palette.accentHover,
          colorLinkActive: palette.accentActive,
          controlOutline: palette.accent,
          colorError: errorPalette.accent,
          colorErrorHover: errorPalette.accentHover,
          colorErrorActive: errorPalette.accentActive,
          colorErrorText: errorPalette.accent,
          colorErrorTextHover: errorPalette.accentHover,
          colorErrorTextActive: errorPalette.accentActive,
          colorErrorBg: errorPalette.background,
          colorErrorBgHover: errorPalette.backgroundHover,
          colorErrorBgActive: errorPalette.backgroundActive,
          colorErrorBgFilledHover: errorPalette.backgroundHover,
          colorBgLayout: '#f5f4fb',
          borderRadius: 12,
          colorText: '#27253f',
          colorTextSecondary: '#66627c',
          colorTextPlaceholder: '#736d85',
          colorBorder: '#dcd9ec',
          colorBorderSecondary: '#ebe9f4',
          controlHeight: 40,
          controlHeightSM: 32,
          fontSize: 14,
          fontFamily: '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        components: {
          Layout: { headerBg: '#ffffff', siderBg: '#ffffff' },
          Menu: {
            itemBorderRadius: 6,
            itemSelectedColor: palette.accent,
            itemSelectedBg: palette.background,
            itemHoverColor: palette.accentHover,
            itemHoverBg: palette.backgroundHover,
            itemActiveBg: palette.backgroundActive,
          },
          // Button elevation is independent of the stronger keyboard focus color.
          Button: {
            defaultShadow: 'none',
            primaryShadow: 'none',
            dangerShadow: 'none',
            colorPrimaryBorder: palette.backgroundActive,
            defaultHoverColor: palette.accentHover,
            defaultHoverBorderColor: palette.accentHover,
            defaultHoverBg: palette.background,
            defaultActiveColor: palette.accentActive,
            defaultActiveBorderColor: palette.accentActive,
            defaultActiveBg: palette.backgroundHover,
            textTextHoverColor: palette.accentHover,
            textTextActiveColor: palette.accentActive,
            textHoverBg: palette.background,
          },
          Input: {
            hoverBorderColor: palette.accentHover,
            activeBorderColor: palette.accent,
            activeShadow: `0 0 0 2px ${palette.accent}`,
          },
          InputNumber: {
            hoverBorderColor: palette.accentHover,
            activeBorderColor: palette.accent,
            activeShadow: `0 0 0 2px ${palette.accent}`,
          },
          Select: {
            hoverBorderColor: palette.accentHover,
            activeBorderColor: palette.accent,
            activeOutlineColor: palette.accent,
            optionSelectedBg: palette.backgroundHover,
            optionSelectedColor: palette.accent,
          },
          DatePicker: {
            hoverBorderColor: palette.accentHover,
            activeBorderColor: palette.accent,
            activeShadow: `0 0 0 2px ${palette.accent}`,
          },
        },
      }}
    >
      <AntdApp
        className="themed-app"
        message={{
          top: 'var(--notice-top, 80px)',
          pauseOnHover: false,
          transitionName: 'workbench-toast',
          classNames: { root: 'workbench-notice' },
        }}
      >
        {children}
      </AntdApp>
    </ConfigProvider>
  );
}
