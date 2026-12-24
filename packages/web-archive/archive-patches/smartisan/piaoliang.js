import { installDesktop } from "./piaoliang-desktop.js";
import { createPreviewMask } from "./piaoliang-mask.js";
import { installMobile } from "./piaoliang-mobile.js";

const { pathname } = new URL(window.wbinfo.url);
if (pathname === "/proudm/" || pathname === "/proud/") {
	const mobile = matchMedia("(max-width: 736px)");
	const isMobile = pathname === "/proudm/";
	const player = window.__WB_top_frame;
	let editor;
	let busy = false;

	// A local decode or poster render belongs to this document. Let it finish
	// before transferring its result, then use the latest viewport width.
	function track(task) {
		return async (...args) => {
			busy = true;
			try {
				await task(...args);
			} finally {
				busy = false;
				selectEditor();
			}
		};
	}

	const page = isMobile ? installMobile(track) : installDesktop(track);

	function switchPage() {
		window.WB_wombat_location.replace(mobile.matches ? "/proudm/" : "/proud/");
	}

	function selectEditor() {
		if (busy || mobile.matches === isMobile) return;
		mobile.removeEventListener("change", selectEditor);
		const state = { ...readForm(editor), ...page.snapshot(editor) };
		player.piaoliangDraft = player.structuredClone ? player.structuredClone(state) : state;
		switchPage();
	}

	async function start() {
		editor = await loadEditor(page.patch);
		await page.ready?.(editor);
		document.addEventListener("focusin", placeDefaultCaret);

		// Only the owning player survives the document switch. Never put local
		// photos in shared storage or in the replay URL.
		const draft = player.piaoliangDraft;
		delete player.piaoliangDraft;
		if (draft) {
			restoreForm(editor, draft);
			await page.restore(editor, draft);
		}

		mobile.addEventListener("change", selectEditor);
		selectEditor();
	}

	if (mobile.matches === isMobile) start();
	else switchPage();
}

// Keep the original drawing and pointer coordinates in CSS pixels.
function resizePreview(ctx, width, height, ratio = devicePixelRatio) {
	const { canvas } = ctx;
	canvas.width = Math.round(width * ratio);
	canvas.height = Math.round(height * ratio);
	ctx.scale(canvas.width / width, canvas.height / height);
}

function placeDefaultCaret({ target }) {
	if (!target.matches(".dec_text.default")) return;
	// Pointer focus precedes the browser's own caret placement.
	requestAnimationFrame(() => {
		target.setSelectionRange(target.value.length, target.value.length);
	});
}

// Both archived main.js files export window.init and immediately call it. Suppress
// that call and initialize once with access to the editor's private crop state.
async function loadEditor(patch) {
	const url = await new Promise((resolve) => {
		Object.defineProperty(window, "init", {
			configurable: true,
			get: () => () => {},
			set() {
				resolve(document.currentScript.src);
			},
		});
	});
	delete window.init;
	const response = await fetch(url);
	const script = document.createElement("script");
	script.textContent = patch(await response.text());
	document.body.append(script);
	script.remove();
	script.editor.resizePreview = resizePreview;
	script.editor.createPreviewMask = createPreviewMask;
	return script.editor;
}

function readForm(editor) {
	const style = document.getElementById("type_a").checked ? 0 : 1;
	const fields = Array.from(document.querySelectorAll(".dec_text"), (field) => field.value);
	const name = fields.pop();
	const variants = editor.variants.slice();
	variants[style] = fields;
	return {
		style,
		variants,
		name,
		gender: editor.gender,
		color: document.querySelector(".color:checked").value,
	};
}

function restoreForm(editor, { style, variants, name, gender, color }) {
	editor.variants.splice(0, 2, ...variants);
	document.querySelectorAll(".dec_text")[9].value = name;
	document.getElementById(style ? "type_b" : "type_a").click();
	document.getElementById(["boy", "girl", "obj"][gender - 1]).click();
	document.querySelectorAll(".color")[color - 1].checked = true;
}
