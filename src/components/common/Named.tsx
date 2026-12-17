/**
 * Chinese on the site is written English (pinyin, characters):
 * "Three-Body Posture (sān tǐ shì, 三体式)", "Song Shirong (Sòng Shìróng, 宋世荣)".
 * The pinyin is italic; the characters are marked as Chinese for screen
 * readers and drawn in the site's Chinese font.
 */
import type { ChineseName } from '../../content/songLineage';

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

/** "English (pinyin, 汉字)" */
const Named = ({ name, en }: { name: ChineseName; en?: string }) => (
	<>
		{en ?? name.en} <PinyinHanzi py={name.py} zh={name.zh} />
	</>
);

export default Named;
