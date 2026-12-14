import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import App from '@/app/App';
import { ThemeProvider } from '@/features/settings/ThemeProvider';
import { AsyncBoundary } from '@/shared/ui/AsyncBoundary';
import 'antd/dist/reset.css';
import '@/shared/styles/base.css';

dayjs.locale('zh-cn');
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AsyncBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </AsyncBoundary>
  </StrictMode>,
);
