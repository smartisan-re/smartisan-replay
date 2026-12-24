export interface Ringtone {
	/** 原始分类与文件名（不含扩展名），避免两个分类的同名素材冲突。 */
	id: string;
	/** 原始 Ogg 文件的 TITLE 标签，不根据文件名翻译。 */
	name: string;
	url: string;
}
