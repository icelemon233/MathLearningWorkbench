import { Dropdown } from 'antd';
import { BgColorsOutlined, LogoutOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Brand } from '@/shared/ui/Brand';
import { useWorkbench } from './workbench';

export const navigation = [
  { id: 'overview', label: '工作台' },
  { id: 'students', label: '学生档案' },
  { id: 'lessons', label: '课堂记录' },
  { id: 'knowledge', label: '知识目录' },
  { id: 'reports', label: '月度报告' },
] as const;

type Props = { loading: boolean; error: string; refresh: () => void; signOut: () => Promise<void> };
export default function Header({ loading, error, refresh, signOut }: Props) {
  const { open, navigate, destination, busy } = useWorkbench();
  const sync = error ? '同步中断' : loading ? '正在同步' : '云端已同步';
  return (
    <header className="app-header">
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        跳到主要内容
      </a>
      <Brand onClick={() => navigate({ page: 'overview' })} />
      <nav aria-label="主导航">
        {navigation.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            disabled={busy}
            aria-current={destination.page === id ? 'page' : undefined}
            onClick={() => navigate({ page: id })}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="app-actions">
        <button
          className="icon-button"
          type="button"
          aria-label="搜索工作台"
          title="搜索工作台 (Ctrl + K)"
          disabled={busy}
          onClick={() => open({ kind: 'search' })}
        >
          <SearchOutlined aria-hidden="true" />
        </button>
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              {
                key: 'refresh',
                label: loading ? '正在同步' : '刷新记录',
                icon: <ReloadOutlined aria-hidden="true" spin={loading} />,
                disabled: loading,
                onClick: refresh,
              },
              {
                key: 'theme',
                label: '主题色设置',
                icon: <BgColorsOutlined aria-hidden="true" />,
                onClick: () => open({ kind: 'theme' }),
              },
              { type: 'divider' },
              {
                key: 'exit',
                label: '退出登录',
                icon: <LogoutOutlined aria-hidden="true" />,
                onClick: () => void signOut(),
              },
            ],
          }}
        >
          <button
            type="button"
            className={'account-button ' + (error ? 'sync-broken' : loading ? 'syncing' : '')}
            disabled={busy}
            title={sync}
            aria-label={'教师账户，' + sync}
          >
            师
          </button>
        </Dropdown>
      </div>
    </header>
  );
}
