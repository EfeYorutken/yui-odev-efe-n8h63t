
import { At as require_hanji, Wt as chalk } from "./errors-CwHut8V4.js";
//#region src/cli/selector-ui.ts
var import_hanji = require_hanji();
var Select = class extends import_hanji.Prompt {
	data;
	constructor(items) {
		super();
		this.on("attach", (terminal) => terminal.toggleCursor("hide"));
		this.on("detach", (terminal) => terminal.toggleCursor("show"));
		this.data = new import_hanji.SelectState(items.map((it) => ({
			label: it,
			value: `${it}-value`
		})));
		this.data.bind(this);
	}
	render(status) {
		if (status === "submitted" || status === "aborted") return "";
		let text = ``;
		this.data.items.forEach((it, idx) => {
			text += idx === this.data.selectedIdx ? `${chalk.green("❯ " + it.label)}` : `  ${it.label}`;
			text += idx !== this.data.items.length - 1 ? "\n" : "";
		});
		return text;
	}
	result() {
		return {
			index: this.data.selectedIdx,
			value: this.data.items[this.data.selectedIdx].value
		};
	}
};
//#endregion
export { Select as t };
