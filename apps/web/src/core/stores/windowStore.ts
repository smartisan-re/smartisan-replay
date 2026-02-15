import { createStore } from "solid-js/store";

export interface WindowInstance {
  id: string;
  appInstanceId: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  restoreGeometry?: { x: number; y: number; width: number; height: number };
}

export interface WindowState {
  windows: Record<string, WindowInstance>;
  windowStack: string[]; // Z-order: 最后的在最上面
  focusedWindowId: string | null;
}

const [windowStore, setWindowStore] = createStore<WindowState>({
  windows: {},
  windowStack: [],
  focusedWindowId: null,
});

// 窗口操作
export const windowActions = {
  createWindow(window: WindowInstance) {
    setWindowStore("windows", window.id, window);
    setWindowStore("windowStack", (stack) => [...stack, window.id]);
    setWindowStore("focusedWindowId", window.id);
  },

  closeWindow(windowId: string) {
    setWindowStore("windows", windowId, undefined!);
    setWindowStore("windowStack", (stack) => stack.filter((id) => id !== windowId));
    setWindowStore("focusedWindowId", (id) => (id === windowId ? null : id));
  },

  focusWindow(windowId: string) {
    setWindowStore("windowStack", (stack) => {
      const filtered = stack.filter((id) => id !== windowId);
      return [...filtered, windowId];
    });
    setWindowStore("focusedWindowId", windowId);
  },

  updateWindowPosition(windowId: string, x: number, y: number) {
    const window = windowStore.windows[windowId];
    if (window && !window.maximized) {
      setWindowStore("windows", windowId, { x, y });
    }
  },

  updateWindowSize(windowId: string, width: number, height: number) {
    const window = windowStore.windows[windowId];
    if (window && !window.maximized) {
      setWindowStore("windows", windowId, {
        width: Math.max(200, width),
        height: Math.max(100, height),
      });
    }
  },

  toggleMinimize(windowId: string) {
    const window = windowStore.windows[windowId];
    if (window) {
      setWindowStore("windows", windowId, "minimized", !window.minimized);
    }
  },

  toggleMaximize(windowId: string) {
    const window = windowStore.windows[windowId];
    if (!window) return;

    if (window.maximized) {
      const restore = window.restoreGeometry || { x: 100, y: 100, width: 600, height: 400 };
      setWindowStore("windows", windowId, {
        maximized: false,
        x: restore.x,
        y: restore.y,
        width: restore.width,
        height: restore.height,
      });
    } else {
      setWindowStore("windows", windowId, {
        maximized: true,
        restoreGeometry: { x: window.x, y: window.y, width: window.width, height: window.height },
        x: 0,
        y: 0,
        width: window.width,
        height: window.height,
      });
    }
  },
};

export { windowStore };

