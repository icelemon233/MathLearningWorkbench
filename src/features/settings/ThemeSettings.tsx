import { useState, useEffect } from 'react';
import { Button, ColorPicker, Form, Input, Space, Typography, type ColorPickerProps } from 'antd';
import { CheckOutlined, ReloadOutlined } from '@ant-design/icons';
import { DEFAULT_THEME_COLOR, normalizeThemeColor, THEME_PRESETS } from './theme';
import { useTheme } from './ThemeProvider';

type PickerColor = Parameters<NonNullable<ColorPickerProps['onChange']>>[0];
export default function ThemeSettings({ close }: { close: () => void }) {
  const { color, setColor, remembered } = useTheme();
  const [input, setInput] = useState(color);
  const [picker, setPicker] = useState<PickerColor | string>(color);
  const [error, setError] = useState('');
  useEffect(() => {
    setInput(color);
    setError('');
    setPicker((current) =>
      (typeof current === 'string' ? current : current.toHexString()) === color ? current : color,
    );
  }, [color]);
  const apply = () => {
    const next = normalizeThemeColor(input);
    if (!next) {
      setError('请输入 3 位或 6 位十六进制颜色，例如 #0f766e。');
      return;
    }
    setColor(next);
    setInput(next);
    setError('');
  };
  return (
    <div className="page-stack">
      <div className="theme-presets">
        {THEME_PRESETS.map((preset) => (
          <Button
            key={preset.color}
            aria-label={`使用${preset.label}主题色`}
            aria-pressed={color === preset.color}
            className={color === preset.color ? 'theme-preset selected' : 'theme-preset'}
            onClick={() => {
              setColor(preset.color);
              setInput(preset.color);
              setError('');
            }}
          >
            <span className="theme-swatch" style={{ background: preset.color }} aria-hidden />
            {preset.label}
            {color === preset.color && <CheckOutlined aria-hidden="true" />}
          </Button>
        ))}
      </div>
      <Form layout="vertical" onFinish={apply}>
        <Form.Item label="自选颜色" style={{ marginBottom: 16 }}>
          <ColorPicker
            value={picker}
            format="hex"
            disabledFormat
            disabledAlpha
            destroyOnHidden
            onChange={(value) => {
              setPicker(value);
              setColor(value.toHexString());
              setInput(value.toHexString());
              setError('');
            }}
          >
            <Button icon={<span className="theme-swatch" style={{ background: color }} aria-hidden />}>
              打开色盘
            </Button>
          </ColorPicker>
        </Form.Item>
        <Form.Item
          label="颜色值"
          htmlFor="theme-color-value"
          validateStatus={error ? 'error' : undefined}
          help={error || ''}
          style={{ marginBottom: 0 }}
        >
          <Space.Compact className="full-width">
            <Input
              id="theme-color-value"
              aria-label="颜色值"
              value={input}
              maxLength={7}
              placeholder="#0f766e"
              onChange={(event) => {
                setInput(event.target.value);
                setError('');
              }}
            />
            <Button type="primary" htmlType="submit">
              应用颜色
            </Button>
          </Space.Compact>
        </Form.Item>
      </Form>
      {!remembered && (
        <Typography.Text type="secondary">颜色已应用，但当前浏览器无法保存偏好。</Typography.Text>
      )}
      <div className="form-footer">
        <Button
          icon={<ReloadOutlined aria-hidden="true" />}
          onClick={() => {
            setColor(DEFAULT_THEME_COLOR);
            setInput(DEFAULT_THEME_COLOR);
            setError('');
          }}
        >
          恢复默认
        </Button>
        <Button type="primary" onClick={close}>
          完成
        </Button>
      </div>
    </div>
  );
}
