import { MAX_HISTORY_LENGTH } from "./model";
import type { TileDocument, TilePatch } from "./TileDocument";

export class History {
	readonly #document: TileDocument;
	readonly #onChange: (canUndo: boolean, canRedo: boolean) => void;
	readonly #undo: TilePatch[][] = [];
	readonly #redo: TilePatch[][] = [];

	constructor(document: TileDocument, onChange: (canUndo: boolean, canRedo: boolean) => void) {
		this.#document = document;
		this.#onChange = onChange;
	}

	push(patches: TilePatch[]) {
		this.#undo.push(patches);
		if (this.#undo.length > MAX_HISTORY_LENGTH) this.#undo.shift();
		this.#redo.length = 0;
		this.#notify();
	}

	undo() {
		const patches = this.#undo.pop();
		if (!patches) return;
		this.#document.apply(patches, "before");
		this.#redo.push(patches);
		this.#notify();
	}

	redo() {
		const patches = this.#redo.pop();
		if (!patches) return;
		this.#document.apply(patches, "after");
		this.#undo.push(patches);
		this.#notify();
	}

	#notify() {
		this.#onChange(this.#undo.length > 0, this.#redo.length > 0);
	}
}
