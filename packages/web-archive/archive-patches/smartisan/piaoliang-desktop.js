import { renderPoster } from "./piaoliang-poster.js";

// proud/asset1440599057840 keeps the last confirmed image in Bt while a
// replacement is being edited. After Cancel, only Bt describes the real crop.
function patch(source) {
	return (
		source
			// The first script execution already registered the QR library.
			.split(";var QRCode;")[0]
			.replace(/m\.src="[^"]+getMask\.php[^,]+/, "m.src=editor.createPreviewMask(o)")
			// Draw the grayscale source (g) directly. The original drag, zoom and
			// color handlers resample it through a 1x canvas before each repaint.
			.replaceAll("b.width=534,b.height=489", "editor.resizePreview(bt,534,489)")
			.replace(
				"T.width=2*o,T.height=2*n,Et.drawImage(c,0,0,2*o,2*n)",
				"editor.resizePreview(Et,o,n,Math.max(2,devicePixelRatio)),Et.drawImage(c,0,0,o,n)",
			)
			.replace("Et.getImageData(0,0,2*o,2*n)", "Et.getImageData(0,0,T.width,T.height)")
			.replaceAll("T.width=o,T.height=n,Et.drawImage(g,0,0,o,n),", "")
			.replaceAll("bt.drawImage(T,r,a)", "bt.drawImage(g,r,a,o,n)")
			.replace("qt(function(){xt()})", "qt(function(){Xt(0,0)})")
			.replaceAll("bt.drawImage(m,u,l)", "bt.drawImage(m,u,l,i,s)")
			// Only scale the thumbnail, not the original crop stored in the form.
			.replace("T.width=108,T.height=177", "editor.resizePreview(Et,108,177)")
			.replace("Et.getImageData(0,0,108,177)", "Et.getImageData(0,0,T.width,T.height)")
			.replace(
				"_.style.backgroundImage=",
				'_.style.backgroundSize="108px 177px",_.style.backgroundImage=',
			)
			.replace("if(Nt(),this.files)", "if(this.files)")
			.replace("c=new Image,c.src=t.URL.createObjectURL(e),c.onload=Ot", "editor.choosePhoto(e)")
			.replace('Dt(E,"loaded"),Ut()', 'Dt(E,"loaded"),Ut(),editor.loaded?.()')
			.replace(
				"t.init=ee",
				`
			const editor = (document.currentScript.editor = {
				variants: vt,
				get gender() {
					return gt;
				},
				get dirty() {
					return zt();
				},
				crop(image, left, top, width, height) {
					const scaleX = image.width / width;
					const scaleY = image.height / height;
					return {
						x: (u - left) * scaleX,
						y: (l - top) * scaleY,
						width: i * scaleX,
						height: s * scaleY,
					};
				},
				get confirmed() {
					if (!Bt.image) return;
					return {
						file: Bt.image.file,
						crop: this.crop(Bt.image, Bt.fitLeft, Bt.fitTop, Bt.fitWidth, Bt.fitHeight),
						color: Bt.color,
					};
				},
				get editing() {
					if (Mt(E, "hidden")) return;
					return { file: c.file, crop: Mt(E, "loaded") ? this.crop(c, r, a, o, n) : undefined };
				},
				load(file) {
					return new Promise((resolve) => {
						this.loaded = resolve;
						Nt();
						const url = URL.createObjectURL(file);
						c = new Image();
						c.file = file;
						c.onload = () => {
							URL.revokeObjectURL(url);
							Ot();
						};
						c.onerror = () => {
							URL.revokeObjectURL(url);
							// Use the original Cancel action before handing off the draft.
							Pt();
							resolve();
						};
						c.src = url;
					});
				},
				setCrop(box) {
					o = (i * c.width) / box.width;
					n = (s * c.height) / box.height;
					r = u - (box.x * o) / c.width;
					a = l - (box.y * n) / c.height;
					ht = 236 * Math.max(0, Math.min(1, (o / c.width - d) / (h - d)));
					nt.style.width = ht + "px";
					rt.style.left = ht - 16 + "px";
					Xt(0, 0);
				},
				confirm: Ft,
				showPoster(url) {
					ft.img = O.value;
					ft.gender = gt;
					ft.color = mt;
					ft.dec = Array.from(A, (field) => field.value);
					Dt(N, "hidden");
					Wt({ code: 0, data: { image: url, download: url } });
				},
			});
			t.init = ee
		`,
			)
	);
}

export function installDesktop(track) {
	// Hide sharing before the first paint, including after the original script enables it.
	const style = document.createElement("style");
	style.textContent = ".top_nav .weibo, .top_nav .share { display: none; }";
	document.head.append(style);

	let poster;
	let posterUrl;
	function setPoster(blob) {
		if (posterUrl) URL.revokeObjectURL(posterUrl);
		poster = blob;
		posterUrl = URL.createObjectURL(blob);
	}

	const open = XMLHttpRequest.prototype.open;
	XMLHttpRequest.prototype.open = function (method, url, ...args) {
		open.call(this, method, url, ...args);
		const { pathname } = new URL(url, window.wbinfo.url);
		if (pathname === "/proud/get_user_info.php") {
			// No Weibo session. Leave the account menu hidden.
			this.send = () => {};
		}
		if (pathname === "/proud/getInfo.php") {
			const send = this.send;
			this.send = track(async (body) => {
				const params = new URLSearchParams(body);
				const photo = new Image();
				photo.src = params.get("image");
				await photo.decode();
				const canvas = await renderPoster(params, photo);
				const blob = await new Promise((resolve) => canvas.toBlob(resolve));
				setPoster(blob);

				// The original success handler tracks edits and enables the update prompt.
				const response = { code: 0, data: { image: posterUrl, download: posterUrl } };
				open.call(
					this,
					"GET",
					"data:application/json," + encodeURIComponent(JSON.stringify(response)),
				);
				this.addEventListener("load", configureResult);
				send.call(this);
			});
		}
	};

	return {
		patch,
		ready(editor) {
			editor.choosePhoto = track((file) => editor.load(file));
		},
		snapshot(editor) {
			const { confirmed, editing } = editor;
			if (confirmed && !editor.dirty) confirmed.poster = poster;
			return { confirmed, editing };
		},
		async restore(editor, { confirmed, editing, color }) {
			// Rebuild the original Cancel target before opening the pending edit.
			const colors = document.querySelectorAll(".color");
			if (confirmed) {
				colors[confirmed.color - 1].checked = true;
				await editor.load(confirmed.file);
				editor.setCrop(confirmed.crop);
				editor.confirm();
				if (confirmed.poster) {
					setPoster(confirmed.poster);
					editor.showPoster(posterUrl);
					configureResult();
				}
			}
			if (editing) {
				colors[color - 1].checked = true;
				await editor.load(editing.file);
				if (editing.crop) editor.setCrop(editing.crop);
			}
		},
	};
}

function configureResult() {
	document.querySelector(".download").download = "漂亮得不像实力派.png";

	// The original handler also enables both share buttons, but the image is local only.
	const weibo = document.querySelector(".weibo");
	weibo.removeAttribute("href");
	weibo.classList.add("disabled");
	const share = document.querySelector(".share");
	share.onclick = null;
	share.classList.add("disabled");
}
