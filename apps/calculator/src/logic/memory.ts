import Decimal from "decimal.js";
import type { MemoryState } from "./types";

export const initialMemoryState = (): MemoryState => ({
	value: "0",
	hasValue: false,
});

export function memoryAdd(memory: MemoryState, currentValue: string): MemoryState {
	const next = new Decimal(memory.hasValue ? memory.value : "0").plus(currentValue);
	return { value: next.toString(), hasValue: true };
}

export function memorySubtract(memory: MemoryState, currentValue: string): MemoryState {
	const next = new Decimal(memory.hasValue ? memory.value : "0").minus(currentValue);
	return { value: next.toString(), hasValue: true };
}

export function memoryClear(): MemoryState {
	return initialMemoryState();
}
