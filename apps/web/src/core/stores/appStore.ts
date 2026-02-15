import { createStore } from "solid-js/store";
import { windowActions } from "./windowStore";

export interface AppInstance {
  id: string;
  appDefinitionId: string;
  windows: string[]; // 关联的窗口 ID
}

export interface AppState {
  apps: Record<string, AppInstance>;
}

const [appStore, setAppStore] = createStore<AppState>({
  apps: {},
});

// 生成唯一 ID
let windowIdCounter = 0;
const generateWindowId = (appId: string) => `${appId}-window-${++windowIdCounter}`;

export const appActions = {
  createApp(appDefinitionId: string): string {
    const appId = `app-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setAppStore("apps", appId, {
      id: appId,
      appDefinitionId,
      windows: [],
    });
    return appId;
  },

  // 为应用创建窗口（统一入口）
  createWindowForApp(
    appId: string,
    options: {
      title: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }
  ): string {
    const windowId = generateWindowId(appId);

    // 创建窗口
    windowActions.createWindow({
      id: windowId,
      appInstanceId: appId,
      title: options.title,
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      minimized: false,
      maximized: false,
    });

    // 关联到应用
    setAppStore("apps", appId, "windows", (windows) => [...windows, windowId]);

    return windowId;
  },

  removeApp(appId: string) {
    // 关闭所有关联的窗口
    const app = appStore.apps[appId];
    if (app) {
      app.windows.forEach((windowId) => {
        windowActions.closeWindow(windowId);
      });
    }
    setAppStore("apps", appId, undefined!);
  },

  // 关闭应用的某个窗口
  closeWindowOfApp(appId: string, windowId: string) {
    // 从 app 的 windows 列表中移除
    setAppStore("apps", appId, "windows", (windows) =>
      windows.filter((id) => id !== windowId)
    );

    // 关闭窗口
    windowActions.closeWindow(windowId);

    // 如果应用没有窗口了，移除应用
    const app = appStore.apps[appId];
    if (app && app.windows.length === 0) {
      setAppStore("apps", appId, undefined!);
    }
  },
};

export { appStore };

