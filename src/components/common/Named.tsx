/**
 * Chinese on the site is written English (pinyin, characters):
 * "Three-Body Posture (sān tǐ shì, 三体式)", "Raphael Smith (Shǐ Lèfēi, 史乐飞)".
 * When the English is just the pinyin without tone marks (most names of
 * people, places and arts) the pinyin is the name: "Sòng Shìróng (宋世荣)".
 * Jing Wu Pai keeps its own spelling: "Jing Wu Pai (京武派)".
 * The pinyin is italic; the characters are marked as Chinese for screen
 * readers and drawn in the site's Chinese font.
 */
import type { ChineseName } from '../../content/songLineage';
import { isPinyinName } from '../../utils/pinyin';

/** Characters only, marked as Chinese */
export const Hanzi = ({ children, className = '' }: { children: string; className?: string }) => (
	<span lang='zh' className={`font-chinese whitespace-nowrap ${className}`}>
		{children}
	</span>
);

/** "(pinyin, 汉字)": for after English already in the sentence */
export const PinyinHanzi = ({ py, zh }: { py: string; zh: string }) => (
	<>
		(<em>{py}</em>, <Hanzi>{zh}</Hanzi>)
	</>
);

/**
 * A name on a card. A Chinese name is its pinyin, with the characters under
 * it; an English name keeps "(pinyin, 汉字)" after it.
 */
export const CardName = ({
	en,
	py,
	zh,
	nameClass = '',
	subClass = '',
	zhClass = '',
}: {
	en: string;
	py?: string;
	zh?: string;
	nameClass?: string;
	subClass?: string;
	zhClass?: string;
}) =>
	py && zh && isPinyinName(en, py) ? (
		<>
			<p className={nameClass}>{py}</p>
			<p className={subClass}>
				<Hanzi className={zhClass}>{zh}</Hanzi>
			</p>
		</>
	) : (
		<>
			<p className={nameClass}>{en}</p>
			{py && zh && (
				<p className={subClass}>
					(<em>{py}</em>, <Hanzi className={zhClass}>{zh}</Hanzi>)
				</p>
			)}
		</>
	);

/** "English (pinyin, 汉字)", or "pinyin (汉字)" when the English is just the pinyin */
const Named = ({ name, en }: { name: ChineseName; en?: string }) =>
	isPinyinName(en ?? name.en, name.py) ? (
		<>
			{name.py} (<Hanzi>{name.zh}</Hanzi>)
		</>
	) : (
		<>
			{en ?? name.en} <PinyinHanzi py={name.py} zh={name.zh} />
		</>
	);

export default Named;
