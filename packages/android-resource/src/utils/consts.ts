import jsonPackage from "../../package.json" with { type: "json" };

export const PACKAGE_NAME = jsonPackage.name;
export const SCSS_UTILS_IMPORT_PATH = `${PACKAGE_NAME}/styles/utils.scss`;
