import { Dialog } from '@/shared/ui/Dialog';
import AntTheme from '@/features/settings/AntTheme';
import ThemeSettings from '@/features/settings/ThemeSettings';
export default function LoginTheme({ close }: { close: () => void }) {
  return (
    <AntTheme>
      <Dialog title="主题色设置" close={close}>
        <ThemeSettings close={close} />
      </Dialog>
    </AntTheme>
  );
}
