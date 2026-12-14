import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Alert, Button, Modal } from 'antd';
import { AsyncBoundary } from './AsyncBoundary';

const DirtyContext = createContext<(dirty?: boolean) => void>(() => {});
export function useDirty() {
  return useContext(DirtyContext);
}
type Props = {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
  wide?: boolean;
  error?: string;
};
export function Dialog({ title, children, close, busy = false, wide = false, error }: Props) {
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const errorBox = useRef<HTMLDivElement>(null);
  const lastControl = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    // A form temporarily disables controls while saving. Restore the keyboard
    // position only when the focused element was actually lost.
    const target = lastControl.current;
    if (!busy && !confirm && document.activeElement === document.body && target?.isConnected)
      target.focus({ preventScroll: true });
  }, [busy, confirm]);
  useEffect(() => {
    if (error) errorBox.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);
  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);
  function requestClose() {
    if (busy || confirm) return;
    if (dirty) setConfirm(true);
    else close();
  }
  return (
    <>
      {/* Keep action targets stationary even on the first frame after opening. */}
      <Modal
        open
        transitionName="ant-fade"
        title={title}
        onCancel={requestClose}
        footer={null}
        width={wide ? 880 : 620}
        centered
        keyboard={!confirm}
        closable={!busy}
        mask={{ closable: !busy && !confirm }}
        className="workspace-modal"
      >
        <div
          onFocusCapture={(event) => {
            lastControl.current = event.target;
          }}
        >
          <DirtyContext.Provider value={(value = true) => setDirty(value)}>
            <AsyncBoundary>{children}</AsyncBoundary>
          </DirtyContext.Provider>
        </div>
        {error && (
          <div ref={errorBox}>
            <Alert type="error" title={error} role="alert" showIcon className="dialog-error" />
          </div>
        )}
      </Modal>
      {confirm && (
        <Modal
          open
          transitionName="ant-fade"
          title="放弃未保存的修改？"
          centered
          width={395}
          okText="放弃修改"
          okButtonProps={{ danger: true }}
          cancelText="继续编辑"
          onCancel={() => setConfirm(false)}
          onOk={close}
          cancelButtonProps={{ autoFocus: true }}
        >
          关闭后，本次修改将丢失。
        </Modal>
      )}
    </>
  );
}

export function SaveBar({
  busy,
  children,
  disabled = false,
  hint,
}: {
  busy: boolean;
  children: ReactNode;
  disabled?: boolean;
  hint?: ReactNode;
}) {
  return (
    <footer className="form-footer">
      {hint && <span className="muted">{hint}</span>}
      <Button
        type="primary"
        htmlType="submit"
        aria-label={typeof children === 'string' ? children.trim() : undefined}
        aria-busy={busy}
        loading={busy}
        disabled={busy || disabled}
      >
        {children}
      </Button>
    </footer>
  );
}
