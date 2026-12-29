import { Dialog } from "@base-ui/react/dialog";
import { Drawer } from "@base-ui/react/drawer";
import { type ReactNode, useEffect, useRef } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  wide: boolean;
  /** Pinned to the top and shown at once, so its field stays clear of the keyboard and Safari's bars. */
  search?: boolean;
  /** The content fills the panel to its edges and shows the title itself. */
  cover?: boolean;
  children: ReactNode;
}

/** Follows the part of the window the keyboard and Safari's address bar leave visible. */
function useVisibleArea(on: boolean, el: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const v = window.visualViewport;
    if (!on || !v) return;
    const fit = () => {
      el.current?.style.setProperty("--top", `${v.offsetTop}px`);
      el.current?.style.setProperty("--height", `${v.height}px`);
    };
    // The popup mounts just after this runs.
    const id = requestAnimationFrame(fit);
    v.addEventListener("resize", fit);
    v.addEventListener("scroll", fit);
    return () => { cancelAnimationFrame(id); v.removeEventListener("resize", fit); v.removeEventListener("scroll", fit); };
  }, [on, el]);
}

const Cross = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
);

/** A dialog on large screens, a sheet you can swipe away on phones. */
export function Panel({ open, onClose, title, wide, search, cover, children }: Props) {
  const change = (o: boolean) => { if (!o) onClose(); };
  const popup = useRef<HTMLDivElement>(null);
  useVisibleArea(open && !!search && !wide, popup);
  if (wide || search) {
    return (
      <Dialog.Root open={open} onOpenChange={change}>
        <Dialog.Portal>
          <Dialog.Backdrop className="backdrop" data-instant={search || undefined} />
          <Dialog.Popup ref={popup} className={search ? (wide ? "dialog dialog-top" : "search-page") : cover ? "dialog cover" : "dialog"}
            initialFocus={search ? () => popup.current?.querySelector("input") ?? true : undefined} data-instant={search || undefined}>
            <header className="panel-head">
              <Dialog.Title className="panel-title">{title}</Dialog.Title>
              {cover ? <Dialog.Close className="round-close" aria-label="Close"><Cross /></Dialog.Close> : <Dialog.Close className="text-button">Close</Dialog.Close>}
            </header>
            <div className="panel-body">{children}</div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }
  return (
    <Drawer.Root open={open} onOpenChange={change} swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop className="backdrop" />
        <Drawer.Viewport className="drawer-viewport">
          <Drawer.Popup className={cover ? "drawer cover" : "drawer"}>
            <div className="drawer-handle" />
            <header className="panel-head">
              <Drawer.Title className="panel-title">{title}</Drawer.Title>
              {cover ? <Drawer.Close className="round-close" aria-label="Close"><Cross /></Drawer.Close> : <Drawer.Close className="text-button">Close</Drawer.Close>}
            </header>
            <Drawer.Content className="panel-body">{children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
