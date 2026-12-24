import type { ThemeTextStyle } from "./contract";

export function pixiThemeTextStyle(token: Readonly<ThemeTextStyle>) {
	const { shadow } = token;
	return {
		fill: token.fill,
		fontWeight: token.fontWeight,
		dropShadow: {
			alpha: shadow.alpha,
			angle: Math.atan2(shadow.dy, shadow.dx),
			blur: shadow.blur,
			color: shadow.color,
			distance: Math.hypot(shadow.dx, shadow.dy),
		},
	} as const;
}
