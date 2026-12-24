import magnifierImage from "@sos/packages-icons/os_icons/com.smartisanos.quicksearch.png";
import {
	type Accessor,
	batch,
	createEffect,
	createMemo,
	createSignal,
	type JSX,
	Match,
	on,
	onCleanup,
	onMount,
	Show,
	Switch,
} from "solid-js";
import classes from "./index.module.scss";
import { type MagnifierPointerStart, useMagnifierContext } from "./MagnifierRoot.tsx";
import { MagnifierSvgRender } from "./MagnifierSvgRender.tsx";
import { useSvgContext } from "./MagnifierSvgRoot.tsx";
import { svgSamplingExtent } from "./svgDisplacement.ts";
import { WebGpuMagnifier } from "./WebGpuMagnifier.tsx";

// Lens aperture measured in the shared 256 × 256 icon's source pixels.
const APERTURE = { x: 17, y: 15, diameter: 180, imageSize: 256 };
const LENS_CENTER = {
	x: (APERTURE.x + APERTURE.diameter / 2) / APERTURE.imageSize,
	y: (APERTURE.y + APERTURE.diameter / 2) / APERTURE.imageSize,
};
const WEBGPU_LENS_STYLE: JSX.CSSProperties = {
	left: `${(APERTURE.x / APERTURE.imageSize) * 100}%`,
	top: `${(APERTURE.y / APERTURE.imageSize) * 100}%`,
	width: `${(APERTURE.diameter / APERTURE.imageSize) * 100}%`,
};

interface Observation {
	x: number;
	y: number;
	width: number;
	height: number;
	magnification: number;
}

interface MagnifierShellProps {
	children?: (state: {
		observation: Accessor<Observation>;
		bounds: Accessor<{ width: number; height: number }>;
	}) => JSX.Element;
}

export function MagnifierShell(props: MagnifierShellProps) {
	const root = useMagnifierContext();
	return (
		<Show when={root.enabled()}>
			<Shell {...props} />
		</Show>
	);
}

function Shell(props: MagnifierShellProps) {
	const root = useMagnifierContext();
	const svg = useSvgContext();
	const [size, setSize] = createSignal(0);
	const [windowBounds, setWindowBounds] = createSignal({ width: 0, height: 0 });
	const [openingOrigin, setOpeningOrigin] = createSignal<{ x: number; y: number; width: number }>();
	const [entering, setEntering] = createSignal(true);
	const bounds = () => (root.parameters.backend === "svg" ? svg.bounds() : windowBounds());
	const [movedPosition, setMovedPosition] = createSignal<{ x: number; y: number }>();
	const position = createMemo(() => {
		const { width, height } = bounds();
		const origin = openingOrigin();
		const target =
			movedPosition() ??
			(origin
				? { x: origin.x - size() * LENS_CENTER.x, y: origin.y - size() * LENS_CENTER.y }
				: { x: (width - size()) / 2, y: (height - size()) / 2 });
		return {
			x: Math.max(0, Math.min(target.x, width - size())),
			y: Math.max(0, Math.min(target.y, height - size())),
		};
	});
	const aperture = createMemo(() => ({
		x: (size() * APERTURE.x) / APERTURE.imageSize,
		y: (size() * APERTURE.y) / APERTURE.imageSize,
		diameter: (size() * APERTURE.diameter) / APERTURE.imageSize,
	}));
	const lens = createMemo(() => ({
		x: position().x + aperture().x,
		y: position().y + aperture().y,
		diameter: aperture().diameter,
		magnification: root.parameters.magnification,
	}));
	const observation = createMemo(() => {
		const { x, y, diameter, magnification } = lens();
		const width = svgSamplingExtent(diameter) / magnification;
		return {
			x: x + (diameter - width) / 2,
			y: y + (diameter - width) / 2,
			width,
			height: width,
			magnification,
		};
	});
	let element!: HTMLDivElement;
	let button!: HTMLButtonElement;
	let parent!: HTMLElement;
	let drag:
		| { pointerId: number; clientX: number; clientY: number; x: number; y: number; scale: number }
		| undefined;
	function startDrag(pointer: MagnifierPointerStart) {
		drag = {
			pointerId: pointer.pointerId,
			clientX: pointer.clientX,
			clientY: pointer.clientY,
			...position(),
			scale: parent.getBoundingClientRect().width / parent.clientWidth,
		};
		button.setPointerCapture(pointer.pointerId);
	}
	const onPointerDown: JSX.EventHandler<HTMLButtonElement, PointerEvent> = (event) => {
		if (event.button !== 0 || !event.isPrimary) return;
		event.preventDefault();
		button.focus({ preventScroll: true });
		startDrag(event);
	};
	const onPointerMove: JSX.EventHandler<HTMLButtonElement, PointerEvent> = (event) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		setMovedPosition({
			x: drag.x + (event.clientX - drag.clientX) / drag.scale,
			y: drag.y + (event.clientY - drag.clientY) / drag.scale,
		});
	};
	const onKeyDown: JSX.EventHandler<HTMLButtonElement, KeyboardEvent> = (event) => {
		const step = (4 * size()) / root.parameters.size;
		const next = { ...position() };
		switch (event.key) {
			case "ArrowUp":
				next.y -= step;
				break;
			case "ArrowDown":
				next.y += step;
				break;
			case "ArrowLeft":
				next.x -= step;
				break;
			case "ArrowRight":
				next.x += step;
				break;
			default:
				return;
		}
		event.preventDefault();
		event.stopPropagation();
		setMovedPosition(next);
	};
	createEffect(
		on(
			() => size() > 0,
			(ready) => {
				if (!ready) return;
				const interaction = root.takeOpeningInteraction();
				if (!interaction) return;
				button.focus({ preventScroll: true });
				if (interaction.pointer) startDrag(interaction.pointer);
			},
		),
	);
	onMount(() => {
		parent = element.offsetParent as HTMLElement;
		const parentRect = parent.getBoundingClientRect();
		const scale = parentRect.width / parent.clientWidth;
		// Measure before enabling the entry animation, which transforms the shell's bounding rect.
		const initialSize = element.getBoundingClientRect().width / scale;
		const rect = root.openingRect();
		batch(() => {
			if (rect) {
				setOpeningOrigin({
					x: (rect.left + rect.width * LENS_CENTER.x - parentRect.left) / scale,
					y: (rect.top + rect.height * LENS_CENTER.y - parentRect.top) / scale,
					width: rect.width / scale,
				});
			}
			setSize(initialSize);
			setWindowBounds({ width: parent.clientWidth, height: parent.clientHeight });
		});
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				if (entry.target === element) setSize(entry.contentRect.width);
				else setWindowBounds({ width: parent.clientWidth, height: parent.clientHeight });
			}
		});
		observer.observe(element);
		if (root.parameters.backend !== "svg") observer.observe(parent);
		onCleanup(() => observer.disconnect());
	});
	return (
		<div
			ref={element}
			class={classes.magnifier}
			data-ready={size() > 0 ? "" : undefined}
			data-entering={entering() ? "" : undefined}
			style={{
				"--magnifier-position": `translate(${position().x}px, ${position().y}px)`,
				"--magnifier-size": root.parameters.size,
				"--entry-scale": size() > 0 ? (openingOrigin()?.width ?? 0) / size() : 0,
				"transform-origin": `${LENS_CENTER.x * 100}% ${LENS_CENTER.y * 100}%`,
			}}
			onAnimationEnd={() => setEntering(false)}
		>
			<Show when={size() > 0}>
				<Switch>
					<Match when={root.parameters.backend === "svg"}>
						<MagnifierSvgRender aperture={aperture()} optics={root.parameters.svg}>
							{props.children!({ observation, bounds })}
						</MagnifierSvgRender>
					</Match>
					<Match when={root.parameters.backend === "webgpu"}>
						<WebGpuMagnifier
							lens={lens()}
							optics={root.parameters.webgpu}
							style={WEBGPU_LENS_STYLE}
						/>
					</Match>
				</Switch>
			</Show>
			<button
				ref={button}
				type="button"
				class={classes.frameButton}
				aria-label="放大镜，使用方向键移动"
				onKeyDown={onKeyDown}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onLostPointerCapture={() => {
					drag = undefined;
				}}
			>
				<img src={magnifierImage} class={classes.frameImage} alt="" draggable={false} />
			</button>
		</div>
	);
}
