function javaStringHashCode(value: string) {
	let hash = 0;
	for (const character of value) {
		hash = (Math.imul(hash, 31) + character.charCodeAt(0)) | 0;
	}
	return hash;
}

export function getSecondHandOffset(cityId: string) {
	return (javaStringHashCode(cityId) % 45) - 22;
}
