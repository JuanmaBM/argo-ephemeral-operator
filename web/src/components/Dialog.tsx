import { Icon } from './Icon';
import { ReactNode, useEffect, useRef } from 'react';
export function Dialog({
  drawer = false,
  title,
  children,
  close,
}: {
  drawer?: boolean;
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={drawer ? 'cat-drawer' : 'cat-dialog'}
      aria-label={title}
      ref={ref}
      onCancel={close}
    >
      <div className={drawer ? 'cat-page-header cat-dialog-header' : 'cat-page-header'}>
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <Icon name="close" size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
