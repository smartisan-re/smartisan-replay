// 应用定义
export interface AppDefinition {
  id: string;
  name: string;
  icon: string; // 简单用 emoji 作为图标
}

// 应用注册表
export const APP_REGISTRY: Record<string, AppDefinition> = {
  calculator: {
    id: "calculator",
    name: "Calculator",
    icon: "🧮",
  },
  notepad: {
    id: "notepad",
    name: "Notepad",
    icon: "📝",
  },
  filemanager: {
    id: "filemanager",
    name: "File Manager",
    icon: "📁",
  },
  settings: {
    id: "settings",
    name: "Settings",
    icon: "⚙️",
  },
};

// 获取应用定义
export function getAppDefinition(appDefId: string): AppDefinition | undefined {
  return APP_REGISTRY[appDefId];
}

