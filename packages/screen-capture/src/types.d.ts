/// <reference types="@webgpu/types" />
/// <reference types="dom-html-in-canvas" />

export {};

// TypeScript 5.9's DOM library does not yet declare this standard method.
declare global {
	interface ParentNode {
		moveBefore(node: Node, child: Node | null): void;
	}
}
