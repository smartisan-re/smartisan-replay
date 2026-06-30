// @vitest-environment happy-dom
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { DOMParser, DOMSerializer } from "prosemirror-model";
import { describe, expect, it } from "vitest";

function parseHTML(html: string) {
	const container = document.createElement("div");
	container.innerHTML = html;
	return DOMParser.fromSchema(mySchema).parse(container);
}

function serializeFragment(doc: ReturnType<typeof parseHTML>): string {
	const fragment = DOMSerializer.fromSchema(mySchema).serializeFragment(doc.content);
	const wrapper = document.createElement("div");
	wrapper.appendChild(fragment);
	return wrapper.innerHTML;
}

describe("schema toDOM / parseDOM — paragraph align", () => {
	it("parses text-align: center on paragraph", () => {
		const doc = parseHTML('<p style="text-align: center">hi</p>');
		expect(doc.firstChild?.type.name).toBe("paragraph");
		expect(doc.firstChild?.attrs.align).toBe("center");
	});

	it("serialises paragraph(align=center) with inline style", () => {
		const doc = parseHTML('<p style="text-align: center">hi</p>');
		const html = serializeFragment(doc);
		expect(html).toContain("text-align: center");
	});

	it("plain paragraph has no align attribute and no style", () => {
		const doc = parseHTML("<p>hi</p>");
		expect(doc.firstChild?.attrs.align).toBeNull();
		const html = serializeFragment(doc);
		expect(html).not.toContain("text-align");
	});
});

describe("schema toDOM / parseDOM — heading align", () => {
	it("round-trips H1 with center alignment", () => {
		const doc = parseHTML('<h1 style="text-align: center">title</h1>');
		expect(doc.firstChild?.type.name).toBe("heading");
		expect(doc.firstChild?.attrs.level).toBe(1);
		expect(doc.firstChild?.attrs.align).toBe("center");
		const html = serializeFragment(doc);
		expect(html).toContain("<h1");
		expect(html).toContain("text-align: center");
	});

	it("parses H2 as heading with level 2", () => {
		const doc = parseHTML("<h2>sub</h2>");
		expect(doc.firstChild?.attrs.level).toBe(2);
	});
});

describe("schema toDOM / parseDOM — task list (new format)", () => {
	it("parses ul[data-type=taskList] > li[data-checked]", () => {
		const html = `
			<ul data-type="taskList">
				<li data-checked="true">
					<label contenteditable="false"><input type="checkbox"></label>
					<div>done</div>
				</li>
				<li data-checked="false">
					<label contenteditable="false"><input type="checkbox"></label>
					<div>todo</div>
				</li>
			</ul>
		`;
		const doc = parseHTML(html);
		const list = doc.firstChild;
		expect(list?.type.name).toBe("task_list");
		expect(list?.childCount).toBe(2);
		expect(list?.child(0).attrs.checked).toBe(true);
		expect(list?.child(1).attrs.checked).toBe(false);
		expect(list?.child(0).textContent).toBe("done");
	});

	it("serialises task_list to the new DOM shape", () => {
		const doc = parseHTML(
			'<ul data-type="taskList"><li data-checked="true"><label contenteditable="false"><input type="checkbox"></label><div>x</div></li></ul>',
		);
		const html = serializeFragment(doc);
		expect(html).toContain('data-type="taskList"');
		expect(html).toContain('data-checked="true"');
		expect(html).toContain("<label");
		expect(html).toContain('type="checkbox"');
	});
});

describe("schema toDOM / parseDOM — legacy compatibility", () => {
	it("still parses the old ul.task-list / li.task-list-item format", () => {
		const html = `
			<ul class="task-list">
				<li class="task-list-item">
					<input type="checkbox" class="task-list-item-checkbox" checked>
					<span>legacy</span>
				</li>
			</ul>
		`;
		const doc = parseHTML(html);
		const list = doc.firstChild;
		expect(list?.type.name).toBe("task_list");
		expect(list?.child(0).attrs.checked).toBe(true);
		expect(list?.child(0).textContent).toBe("legacy");
	});
});
