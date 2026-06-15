/**
 * 复刻自 com.smartisanos.rotateview.BezierBubbleView。
 *
 * 原版用 Canvas + Paint 自己 onDraw 画圆；Solid 这里改 SVG <circle>，
 * 由父 hook (useBubbleField) 提供 specs() 与 elapsedMs() 信号；本组件只负责按帧采样并渲染。
 */

import { For, createMemo, type Component, type JSX } from "solid-js";
import { bezierPoint } from "../hooks/utils/bezier";
import type { BubbleSpec } from "../hooks/utils/bubble-script";
import { sampleBubble } from "../hooks/utils/bubble-script";

export interface BezierLayerProps {
	specs: () => readonly BubbleSpec[];
	elapsedMs: () => number;
	/** SVG 元素自身的 ref，给 useBubbleField 用以求局部坐标。 */
	ref?: (element: SVGSVGElement) => void;
	style?: JSX.CSSProperties;
	class?: string;
	/** 调试模式：把每条气泡的 cubic bezier 控制路径用细线画出来。 */
	debug?: boolean;
}

export const BezierLayer: Component<BezierLayerProps> = (props) => {
	return (
		<svg
			ref={props.ref}
			class={props.class}
			style={{
				position: "absolute",
				inset: "0",
				width: "100%",
				height: "100%",
				"pointer-events": "none",
				overflow: "visible",
				...props.style,
			}}
		>
			{/* 调试：把每条气泡的 cubic Bezier 控制路径用半透明细线画出来，
			    便于核对方向（红点 → 右侧绕半圈 → 面板中心）。 */}
			{props.debug && (
				<For each={props.specs()}>
					{(spec) => {
						const dAttr = createMemo(() => buildBezierPathD(spec.controlPoints));
						return (
							<path d={dAttr()} fill="none" stroke={spec.color} stroke-width={0.5} opacity={0.05} />
						);
					}}
				</For>
			)}
			<For each={props.specs()}>
				{(spec) => {
					// 每个气泡一份 memo——elapsedMs 变化只对内部表达式生效，避免重建 DOM 节点。
					const sample = createMemo(() => sampleBubble(spec, props.elapsedMs()));
					return (
						<circle
							cx={sample().x}
							cy={sample().y}
							r={sample().radius}
							fill={sample().color}
							opacity={sample().visible ? sample().opacity : 0}
						/>
					);
				}}
			</For>
		</svg>
	);
};

/**
 * 把 controlPoints 拼成 SVG path `d`。
 * - 4 点 → cubic Bezier (M, C)
 * - 3 点 → quadratic Bezier (M, Q)
 * - 其它 → 用 De Casteljau 采样 32 段折线近似（兼容任意阶）。
 */
function buildBezierPathD(controlPoints: readonly { x: number; y: number }[]): string {
	if (controlPoints.length === 0) return "";
	const head = controlPoints[0]!;
	if (controlPoints.length === 4) {
		const [, c1, c2, end] = controlPoints;
		return `M ${head.x} ${head.y} C ${c1!.x} ${c1!.y}, ${c2!.x} ${c2!.y}, ${end!.x} ${end!.y}`;
	}
	if (controlPoints.length === 3) {
		const [, c1, end] = controlPoints;
		return `M ${head.x} ${head.y} Q ${c1!.x} ${c1!.y}, ${end!.x} ${end!.y}`;
	}
	const SAMPLE_COUNT = 32;
	const segments: string[] = [`M ${head.x} ${head.y}`];
	for (let stepIndex = 1; stepIndex <= SAMPLE_COUNT; stepIndex += 1) {
		const point = bezierPoint(controlPoints, stepIndex / SAMPLE_COUNT);
		segments.push(`L ${point.x} ${point.y}`);
	}
	return segments.join(" ");
}
