const letters = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z]/gi, '')
		.toLowerCase();

/** True when the English name is just the pinyin without tone marks ("Li Yujie" / "Lǐ Yǔjié") */
export const isPinyinName = (en: string, py: string) => letters(en) === letters(py);
