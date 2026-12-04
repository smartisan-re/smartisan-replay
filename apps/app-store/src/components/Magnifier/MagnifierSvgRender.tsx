import { createMemo, createUniqueId, For, type JSX, Show } from "solid-js";
import classes from "./index.module.scss";
import type { SvgMagnifierOptics } from "./parameters.ts";
import { createSvgDisplacementMap, createSvgSurface } from "./svgDisplacement.ts";

export function MagnifierSvgRender(props: {
	diameter: number;
	optics: SvgMagnifierOptics;
	children: JSX.Element;
}) {
	const optics = () => props.optics;
	const baseId = `svg-${createUniqueId()}`;
	let version = 0;
	const surface = createMemo(() => createSvgSurface(props.diameter, optics()));
	const map = createMemo(() => ({
		...createSvgDisplacementMap(surface(), optics()),
		// Aave refreshes the filter ID when its map changes to invalidate Safari's cached output.
		id: `${baseId}-${++version}`,
	}));
	return (
		<>
			<div
				class={classes.svgRender}
				style={{ filter: `url(#${map().id})` }}
				inert
				aria-hidden="true"
			>
				{props.children}
			</div>
			<svg class={classes.filterDefinition} aria-hidden="true">
				<defs>
					<filter
						id={map().id}
						filterUnits="userSpaceOnUse"
						primitiveUnits="userSpaceOnUse"
						color-interpolation-filters="sRGB"
						x={-map().padding}
						y={-map().padding}
						width={map().extent}
						height={map().extent}
					>
						<For each={map().maps}>
							{(channel, index) => (
								<feImage
									href={channel.url}
									x={-map().padding}
									y={-map().padding}
									width={map().extent}
									height={map().extent}
									preserveAspectRatio="none"
									result={`map-${index()}`}
								/>
							)}
						</For>
						<feGaussianBlur in="SourceGraphic" stdDeviation={optics().blur} result="source" />
						<Show
							when={map().maps.length === 3}
							fallback={
								<feDisplacementMap
									in="source"
									in2="map-0"
									scale={map().maps[0]!.scale}
									xChannelSelector="R"
									yChannelSelector="G"
								/>
							}
						>
							<feDisplacementMap
								in="source"
								in2="map-0"
								scale={map().maps[0]!.scale}
								xChannelSelector="R"
								yChannelSelector="G"
							/>
							<feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
							<feDisplacementMap
								in="source"
								in2="map-1"
								scale={map().maps[1]!.scale}
								xChannelSelector="R"
								yChannelSelector="G"
							/>
							<feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />
							<feDisplacementMap
								in="source"
								in2="map-2"
								scale={map().maps[2]!.scale}
								xChannelSelector="R"
								yChannelSelector="G"
							/>
							<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
							<feComposite in="red" in2="green" operator="arithmetic" k2="1" k3="1" />
							<feComposite in2="blue" operator="arithmetic" k2="1" k3="1" />
						</Show>
					</filter>
				</defs>
			</svg>
		</>
	);
}
