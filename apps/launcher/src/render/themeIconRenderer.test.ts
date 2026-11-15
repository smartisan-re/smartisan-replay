import { GlProgram, RenderTexture, type Texture, type WebGLRenderer } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import type { LauncherApp } from "../domain/apps";
import type { ThemeIconPresentation } from "../theme/contract";
import type { OrdinaryIconShadowPass } from "./ordinaryIconShadow";
import {
	ThemeIconRenderer,
	originalIconBlendFragment,
	PixiThemeIconBlendPass,
	type ThemeIconBlendPass,
} from "./themeIconRenderer";

const bambooPresentation = {
	family: "light",
	familyFallback: "archive-default",
	blendColor: 0x9b / 0x100,
} as const satisfies ThemeIconPresentation;

const app = {
	id: "settings",
	name: "设置",
	iconUrl: "settings.png",
} as const satisfies LauncherApp;

describe("original theme icon blend", () => {
	it("builds the actual fragment with the original equation on all RGB channels", () => {
		const fragment = originalIconBlendFragment();
		for (const channel of ["r", "g", "b"]) {
			expect(fragment).toContain(
				`diffuse.${channel} = (2.0 * uBlendColor - 1.0) * (sqrt(diffuse.${channel}) - diffuse.${channel}) + diffuse.${channel};`,
			);
		}
		expect(fragment.match(/sqrt\(diffuse\.[rgb]\)/g)).toHaveLength(3);
	});

	it("detaches a disposable family texture before the pass is reused", () => {
		const program = { destroy: vi.fn() } as unknown as GlProgram;
		const programFactory = vi.spyOn(GlProgram, "from").mockReturnValue(program);
		const renderer = { render: vi.fn() } as unknown as WebGLRenderer;
		try {
			const pass = new PixiThemeIconBlendPass(renderer, bambooPresentation.blendColor);
			const firstSource = RenderTexture.create({ width: 8, height: 8 });
			const secondSource = RenderTexture.create({ width: 8, height: 8 });
			const firstDerived = pass.render(firstSource);

			// ThemeIconRenderer owns this exact transition: the synthesized family
			// texture dies immediately after the GPU blend has consumed it.
			firstSource.destroy(true);
			const secondDerived = pass.render(secondSource);

			firstDerived.destroy(true);
			secondDerived.destroy(true);
			secondSource.destroy(true);
			pass.destroy();
		} finally {
			programFactory.mockRestore();
		}
	});
});

describe("theme icon texture ownership", () => {
	it("derives the requested family before blending and caches only the final texture", () => {
		const source = {} as Texture;
		const shadowedDestroy = vi.fn();
		const shadowed = { destroy: shadowedDestroy } as unknown as Texture;
		const derivedDestroy = vi.fn();
		const derived = { destroy: derivedDestroy } as unknown as Texture;
		const sourceTexture = vi.fn(() => source);
		const shadowPass = {
			render: vi.fn(() => shadowed),
			destroy: vi.fn(),
		} satisfies OrdinaryIconShadowPass;
		const blendPass = {
			render: vi.fn(() => derived),
			destroy: vi.fn(),
		} satisfies ThemeIconBlendPass;
		const renderer = new ThemeIconRenderer(
			bambooPresentation,
			sourceTexture,
			shadowPass,
			blendPass,
		);

		expect(renderer.sourceFor(app)).toEqual({
			requestedFamily: "light",
			resolvedFamily: "archive-default",
			url: "settings.png",
		});
		expect(renderer.textureFor(app)).toBe(derived);
		expect(renderer.textureFor({ ...app, id: "settings-copy" })).toBe(derived);
		expect(sourceTexture).toHaveBeenCalledTimes(1);
		expect(shadowPass.render).toHaveBeenCalledWith(source, "light");
		expect(shadowedDestroy).toHaveBeenCalledOnce();
		expect(shadowedDestroy).toHaveBeenCalledWith(true);
		expect(blendPass.render).toHaveBeenCalledWith(shadowed);
		expect(blendPass.render).toHaveBeenCalledTimes(1);

		renderer.destroy();
		renderer.destroy();
		expect(derivedDestroy).toHaveBeenCalledOnce();
		expect(derivedDestroy).toHaveBeenCalledWith(true);
		expect(blendPass.destroy).toHaveBeenCalledOnce();
		expect(shadowPass.destroy).toHaveBeenCalledOnce();
		expect(() => renderer.textureFor(app)).toThrow("ThemeIconRenderer is destroyed");
	});

	it("does not synthesize a family that already has an archived blob", () => {
		const source = {} as Texture;
		const sourceTexture = vi.fn(() => source);
		const shadowPass = {
			render: vi.fn(() => ({}) as Texture),
			destroy: vi.fn(),
		} satisfies OrdinaryIconShadowPass;
		const renderer = new ThemeIconRenderer(
			{ family: "dark", familyFallback: "archive-default", blendColor: 0.5 },
			sourceTexture,
			shadowPass,
		);
		const archived = {
			...app,
			iconVariantUrls: { dark: "settings-dark.png" },
		} satisfies LauncherApp;

		expect(renderer.textureFor(archived)).toBe(source);
		expect(sourceTexture).toHaveBeenCalledWith("settings-dark.png");
		expect(shadowPass.render).not.toHaveBeenCalled();

		renderer.destroy();
		expect(shadowPass.destroy).toHaveBeenCalledOnce();
	});

	it("does not merge a real family blob with a raw fallback that shares its URL", () => {
		const source = {} as Texture;
		const shadowed = { destroy: vi.fn() } as unknown as Texture;
		const firstDerived = { destroy: vi.fn() } as unknown as Texture;
		const secondDerived = { destroy: vi.fn() } as unknown as Texture;
		const shadowPass = {
			render: vi.fn(() => shadowed),
			destroy: vi.fn(),
		} satisfies OrdinaryIconShadowPass;
		const blendPass = {
			render: vi.fn().mockReturnValueOnce(firstDerived).mockReturnValueOnce(secondDerived),
			destroy: vi.fn(),
		} satisfies ThemeIconBlendPass;
		const renderer = new ThemeIconRenderer(
			{ family: "dark", familyFallback: "archive-default", blendColor: 0.6 },
			() => source,
			shadowPass,
			blendPass,
		);

		expect(renderer.textureFor({ ...app, iconVariantUrls: { dark: app.iconUrl } })).toBe(
			firstDerived,
		);
		expect(renderer.textureFor(app)).toBe(secondDerived);
		expect(shadowPass.render).toHaveBeenCalledOnce();
		expect(blendPass.render).toHaveBeenCalledTimes(2);

		renderer.destroy();
	});

	it("requires both derivation boundaries selected by the presentation", () => {
		expect(() => new ThemeIconRenderer(bambooPresentation, () => ({}) as Texture)).toThrow(
			"Archive-default theme icons require an ordinary shadow pass",
		);
		const shadowPass = {
			render: vi.fn(() => ({}) as Texture),
			destroy: vi.fn(),
		} satisfies OrdinaryIconShadowPass;
		expect(
			() => new ThemeIconRenderer(bambooPresentation, () => ({}) as Texture, shadowPass),
		).toThrow("Non-neutral theme icons require a GPU blend pass");
	});

	it("releases a synthesized family texture when the following blend fails", () => {
		const shadowedDestroy = vi.fn();
		const shadowed = { destroy: shadowedDestroy } as unknown as Texture;
		const shadowPass = {
			render: vi.fn(() => shadowed),
			destroy: vi.fn(),
		} satisfies OrdinaryIconShadowPass;
		const blendPass = {
			render: vi.fn(() => {
				throw new Error("blend failed");
			}),
			destroy: vi.fn(),
		} satisfies ThemeIconBlendPass;
		const renderer = new ThemeIconRenderer(
			bambooPresentation,
			() => ({}) as Texture,
			shadowPass,
			blendPass,
		);

		expect(() => renderer.textureFor(app)).toThrow("blend failed");
		expect(shadowedDestroy).toHaveBeenCalledOnce();
		expect(shadowedDestroy).toHaveBeenCalledWith(true);
		renderer.destroy();
	});
});
