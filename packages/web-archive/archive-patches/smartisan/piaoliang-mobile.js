import { renderPoster } from "./piaoliang-poster.js";
import resultStyles from "./piaoliang-result.css?inline";

let photo;
let poster;

// Bridge to the crop canvas in proudm/asset1440644876678. Keep the crop in
// original image pixels, independent of the viewport and device pixel ratio.
function patch(source) {
	return (
		source
			.replace(/f\.src="[^"]+getMask\.php[^,]+/, "f.src=editor.createPreviewMask(n)")
			.replace("c=ne-134", "c=Math.min(ne-134,Math.floor(te*162/99))")
			// The frame no longer fills the available height on tall screens.
			.replace("l=(ne-71-s)/2", "l=editor.centerTop(s)")
			// The old iOS squash detector mistakes transparent pixels for missing rows.
			.replace(
				"var d=de(t);e.drawImage(t,n*d,o*d,a*d,i*d,r,c,l,u)",
				"e.drawImage(t,n,o,a,i,r,c,l,u)",
			)
			.replaceAll("S.width=60,S.height=98", "editor.resizePreview(O,60,98)")
			.replace("le(h)", "le(h),editor.loaded?.()")
			.replace(
				"e.init=_e",
				`
			const editor = (document.currentScript.editor = {
				variants: Q,
				get gender() {
					return F;
				},
				get cropping() {
					return !re(z, "hidden");
				},
				centerTop(height) {
					return a + (c - height) / 2;
				},
				get crop() {
					if (!re(w, "uploaded") && !this.cropping) return;
					return {
						x: ((i - u) * n.width) / d,
						y: ((a - l) * n.height) / s,
						width: (r * n.width) / d,
						height: (c * n.height) / s,
					};
				},
				setCrop(box) {
					d = (r * n.width) / box.width;
					s = (c * n.height) / box.height;
					u = i - (box.x * d) / n.width;
					l = a - (box.y * s) / n.height;
					o = 27 + (te - 124) * Math.max(0, Math.min(1, (d / n.width - h) / (m - h)));
					he();
				},
				resize() {
					const box = this.crop;
					te = innerWidth;
					// Reserve the original 134px of controls and at least a 60 × 98 thumbnail.
					ne = Math.max(innerHeight, 134 + 98);
					oe = "";
					me();
					if (box) {
						fe();
						this.setCrop(box);
					}
				},
				load(data) {
					return new Promise((resolve) => {
						this.loaded = resolve;
						ve(data);
					});
				},
				confirm: we,
			});
			e.init = _e
		`,
			)
	);
}

export function installMobile(track) {
	// The inline device check redirects desktop and non-WeChat visitors before the form loads.
	Object.defineProperty(navigator, "userAgent", {
		configurable: true,
		value: navigator.userAgent + " Android MicroMessenger",
	});

	const initialized = new Promise((resolve) => installLocalPicker(resolve, track));
	const result = installLocalRequests(track);
	let previous;

	function confirmedPhoto(editor) {
		return {
			file: photo.file,
			crop: editor.crop,
			color: document.querySelector(".color:checked").value,
			poster: result.matches(":target") ? poster : undefined,
		};
	}

	return {
		patch,
		async ready(editor) {
			await initialized;
			delete navigator.userAgent;
			installCropControls(document.getElementById("crop_workplace"), editor.confirm);
			// Mobile has no Cancel button, but an edit can continue on desktop.
			// Capture the last confirmation before either Adjust or Replace runs.
			const upload = document.querySelector(".upload");
			// Otherwise the bottom row of the tiled thumbnail repeats under the top border.
			upload.style.backgroundOrigin = "border-box";
			upload.style.backgroundSize = "100% 100%";
			upload.addEventListener(
				"click",
				() => {
					if (editor.crop) previous = confirmedPhoto(editor);
				},
				true,
			);
			window.addEventListener("resize", () => editor.resize());
			editor.resize();
		},
		snapshot(editor) {
			if (!photo) return {};
			if (editor.cropping || !editor.crop) {
				return { confirmed: previous, editing: { file: photo.file, crop: editor.crop } };
			}
			return { confirmed: confirmedPhoto(editor) };
		},
		async restore(editor, { confirmed, editing }) {
			const current = editing ?? confirmed;
			if (!current) return;
			if (editing) previous = confirmed;
			photo = createPhoto(current.file);
			await editor.load({ image_url: photo.image.src, image_file: photo.file.name });
			if (current.crop) editor.setCrop(current.crop);
			if (!editing) {
				editor.confirm();
				if (confirmed.poster) await showPoster(result, confirmed.poster);
			}
		},
	};
}

function createPhoto(file) {
	const image = new Image();
	image.src = URL.createObjectURL(file);
	return { file, image };
}

function installLocalPicker(initialized, track) {
	// jweixin-1.0.0 skips initialization when jWeixin is already present.
	// The original form only picks one image. Keep it local throughout the upload flow.
	window.wx = window.jWeixin = {
		config() {},
		ready(callback) {
			callback();
			initialized();
		},
		chooseImage({ success }) {
			const picker = document.createElement("input");
			picker.type = "file";
			picker.accept = "image/*";
			picker.onchange = track(async () => {
				const [file] = picker.files;
				if (!file) return;

				// main.js clears the previous crop on success and has no image error handler.
				const next = createPhoto(file);
				try {
					await next.image.decode();
				} catch {
					URL.revokeObjectURL(next.image.src);
					document.querySelector(".img").classList.add("error");
					return;
				}
				if (photo) URL.revokeObjectURL(photo.image.src);
				photo = next;
				success({ localIds: ["local"] });
			});
			picker.click();
		},
		uploadImage({ localId, success }) {
			success({ serverId: localId });
		},
	};
}

function localResponse(data) {
	return "data:application/json," + encodeURIComponent(JSON.stringify({ code: 0, data }));
}

function installLocalRequests(track) {
	const result = document.createElement("div");
	result.id = "no_bottom_btn";
	const style = document.createElement("style");
	style.textContent = resultStyles;
	document.head.append(style);

	const open = XMLHttpRequest.prototype.open;
	XMLHttpRequest.prototype.open = function (method, url, ...args) {
		const { pathname } = new URL(url, window.wbinfo.url);
		if (pathname === "/proudm/getWxSignature.php") {
			// The local picker needs no credentials, but main.js waits for wx.ready to measure the crop.
			return open.call(this, "GET", localResponse({}));
		}
		if (pathname === "/proudm/getWxImg.php") {
			const data = { image_url: photo.image.src, image_file: photo.file.name };
			return open.call(this, "GET", localResponse(data));
		}
		open.call(this, method, url, ...args);
		if (pathname === "/proudm/getInfo.php") {
			this.send = track(async (body) => {
				try {
					await showPoster(result, await createPoster(new URLSearchParams(body)));
				} finally {
					document.getElementById("generate_btn").classList.remove("hidden");
					document.getElementById("submit_loading").classList.add("hidden");
					document.querySelector(".loading_layer").classList.add("hidden");
				}
			});
		}
	};
	return result;
}

async function createPoster(params) {
	const canvas = await renderPoster(params, photo.image, {
		x: Number(params.get("x")),
		y: Number(params.get("y")),
		width: Number(params.get("width")),
		height: Number(params.get("height")),
	});
	return new Promise((resolve) => canvas.toBlob(resolve));
}

async function showPoster(result, blob) {
	const image = new Image();
	image.className = "edit_area";
	image.alt = "漂亮得不像实力派";
	image.src = URL.createObjectURL(blob);
	await image.decode();

	// The original button is hidden while generating. Reuse its three-piece artwork.
	const generate = document.getElementById("generate_btn");
	const bar = generate.parentElement.cloneNode(false);
	const download = generate.cloneNode(true);
	download.removeAttribute("id");
	download.classList.remove("hidden");
	download.querySelector(".txt").textContent = "下载海报";
	download.href = image.src;
	download.download = "漂亮得不像实力派.png";
	bar.append(download);

	if (poster) URL.revokeObjectURL(result.firstChild.src);
	poster = blob;
	result.replaceChildren(image, bar);
	document.body.prepend(result);
	// Keep the form in memory so Back still returns to the editor.
	location.hash = result.id;
}

function installCropControls(crop, confirm) {
	const start = crop.ontouchstart;
	const move = crop.ontouchmove;
	const end = crop.ontouchend;
	crop.ontouchstart = crop.ontouchmove = crop.ontouchend = null;
	crop.style.touchAction = "none";
	crop.style.objectFit = "contain";
	crop.style.backgroundColor = "black";

	// Map the contained canvas back to the original editor's logical pixels.
	// Its CSS box excludes the scrollbar, even though main.js uses innerWidth.
	function touch(event) {
		const rect = crop.getBoundingClientRect();
		const scale = Math.max(crop.width / rect.width, crop.height / rect.height);
		return {
			clientX:
				((event.clientX - rect.left - rect.width / 2) * scale + crop.width / 2) / devicePixelRatio,
			clientY:
				((event.clientY - rect.top - rect.height / 2) * scale + crop.height / 2) / devicePixelRatio,
		};
	}

	// The original canvas reserves the bottom-right 83 × 71 for confirmation.
	function hitTest({ clientX, clientY }) {
		const height = crop.height / devicePixelRatio;
		if (clientX < 0 || clientX >= innerWidth || clientY < 0 || clientY >= height) return;
		return clientX >= innerWidth - 83 && clientY >= height - 71 ? "confirm" : "edit";
	}

	let activePointer;
	let pressed;
	crop.onpointerdown = (event) => {
		if (!event.isPrimary || event.button !== 0) return;
		const point = touch(event);
		pressed = hitTest(point);
		// Hiding the canvas on pointerdown sends the tap's click to Generate underneath.
		if (pressed !== "edit") return;
		activePointer = event.pointerId;
		event.touches = [point];
		crop.setPointerCapture(event.pointerId);
		start(event);
	};
	crop.onclick = (event) => {
		if (pressed === "confirm" && hitTest(touch(event)) === "confirm") confirm();
	};
	crop.onpointermove = (event) => {
		if (event.pointerId !== activePointer) return;
		event.touches = [touch(event)];
		move(event);
	};
	crop.onlostpointercapture = (event) => {
		if (event.pointerId !== activePointer) return;
		activePointer = undefined;
		end(event);
	};
}
