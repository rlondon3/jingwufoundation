import React from 'react';

/** Song Shirong's biography, shown in his modal on /lineage. */

const P: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<p className='mb-4 text-gray-700 leading-relaxed'>{children}</p>
);

const H3: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<h3 className='text-xl font-bold text-gray-900 mt-8 mb-3'>{children}</h3>
);

const H4: React.FC<{ children: React.ReactNode }> = ({ children }) => (
	<h4 className='text-lg font-semibold text-gray-900 mt-6 mb-3'>{children}</h4>
);

/** A Chinese term with its pinyin, e.g. 德高艺绝 (dé gāo yì jué) */
const Term: React.FC<{ zh: string; py: string }> = ({ zh, py }) => (
	<>
		{zh} (<em>{py}</em>)
	</>
);

const CLASSICS = [
	{ zh: '内功经', py: 'Nèigōng Jīng', en: 'Classic of Internal Training' },
	{ zh: '纳卦经', py: 'Nàguà Jīng', en: 'Classic of Incorporating the Trigrams' },
	{ zh: '神运经', py: 'Shényùn Jīng', en: 'Classic of Spiritual Movement' },
	{ zh: '地龙经', py: 'Dìlóng Jīng', en: 'Classic of the Earth Dragon' },
];

const SongShirongBio: React.FC = () => (
	<div className='max-w-none'>
		<H3>The Man and His Martial Attainment</H3>
		<P>
			Song Shirong (1849–1927) was a prominent master of Xingyiquan and a
			disciple of Li Luoneng (李洛能, <em>Lǐ Luònéng</em>). Recognized as the
			founding figure of Song Style Xingyiquan, he distinguished himself among
			the Xingyiquan masters of his generation through his cultivation of
			softness, his profound understanding of internal training, and his
			ability to transform force with extraordinary subtlety.
		</P>
		<P>
			Historical accounts portray Song as a man whose martial attainment was
			matched by his personal character. Wu Xingu (吴心谷, <em>Wú Xīngǔ</em>)
			described him as possessing <Term zh='德高艺绝' py='dé gāo yì jué' /> —
			lofty virtue and extraordinary artistry. His reputation rested not only
			upon his technical accomplishments but also upon his character as a
			teacher and an exemplar of the martial tradition.
		</P>
		<P>
			Among his peers, Song was particularly distinguished by his attainment of
			softness. Liu Weixiang (刘纬祥, <em>Liú Wěixiáng</em>), who received
			instruction from Guo Yunshen, Song Shirong, and Bai Xiyuan, is credited
			with characterizing the three masters through their respective
			strengths:
		</P>
		<blockquote className='my-6 border-l-4 border-secondary-500 bg-secondary-50/60 rounded-r-lg px-5 py-4'>
			<p lang='zh' className='text-lg text-gray-900'>
				郭云深之力，宋世荣之柔，白西园之巧。
			</p>
			<p className='mt-2 text-gray-600 italic'>
				Guō Yúnshēn zhī lì, Sòng Shìróng zhī róu, Bái Xīyuán zhī qiǎo.
			</p>
			<p className='mt-2 text-gray-800'>
				The strength of Guo Yunshen, the softness of Song Shirong, and the
				ingenuity of Bai Xiyuan.
			</p>
		</blockquote>
		<P>
			This distinction was echoed in later assessments of Xingyiquan. Writing
			in 1935, Tian Zhenfeng (田镇峰, <em>Tián Zhènfēng</em>) regarded Song as a
			benchmark for the attainment of 柔劲 (<em>róujìn</em>), or soft Jin,
			identifying Sun Lutang as foremost among those who attained this quality
			after Song.
		</P>
		<P>
			The Xingyiquan instructional lectures associated with Baoding Middle
			School likewise characterized Song's boxing as profoundly adaptable and
			subtle, employing the expression <Term zh='虚实莫测' py='xūshí mòcè' /> —
			emptiness and fullness impossible to discern.
		</P>
		<P>
			These descriptions suggest that Song's distinction lay not in softness as
			an absence of strength, but in his capacity to employ and transform force
			without allowing an opponent to readily discern its organization.
		</P>
		<P>
			Sun Lutang (孙禄堂, <em>Sūn Lùtáng</em>), in his work{' '}
			<em>Quanyi Shuzhen</em> (《拳意述真》, <em>Quányì Shùzhēn</em>), recorded
			accounts of Song's extraordinary physical and martial abilities. His
			descriptions of Song's Snake, Swallow, and Wildcat methods illustrate a
			practitioner whose command of the animal forms extended beyond their
			outward movements.
		</P>
		<P>
			Central to Sun's account was Song's attainment in{' '}
			<Term zh='格物' py='géwù' />, the investigation of the inherent nature of
			things. Song's practice of the animal forms was understood as an
			investigation into the qualities, capacities, and principles embodied by
			each animal, rather than merely the reproduction of its external
			appearance.
		</P>
		<P>
			Taken together, these historical accounts portray Song Shirong as a
			martial artist of exceptional technical refinement, intellectual depth,
			adaptability, and personal virtue. His reputation among other Xingyiquan
			practitioners was founded upon the subtlety of his skill and the depth of
			his understanding of the art.
		</P>

		<H3>His Contributions to Xingyiquan</H3>
		<P>
			Song Shirong's contribution to Xingyiquan is most clearly understood
			through the relationship he established between classical theory,
			internal cultivation, bodily organization, and martial application. His
			legacy, preserved through Song Style Xingyiquan, is distinguished by the
			systematic development of internal skill and its expression through the
			traditional curriculum of the art.
		</P>

		<H4>The Integration of the Internal Classics</H4>
		<P>
			One of the defining characteristics of Song Style Xingyiquan is the
			central position occupied by the internal classics, collectively known as
			the <Term zh='内功四经' py='Nèigōng Sìjīng' /> — the Four Classics of
			Internal Training:
		</P>
		<div className='my-6 overflow-x-auto rounded-lg border border-gray-200'>
			<table className='w-full text-left text-sm sm:text-base'>
				<thead className='bg-gray-50 text-gray-900'>
					<tr>
						<th scope='col' className='px-4 py-2 font-semibold'>
							Classic
						</th>
						<th scope='col' className='px-4 py-2 font-semibold'>
							Translation
						</th>
					</tr>
				</thead>
				<tbody className='divide-y divide-gray-200 text-gray-700'>
					{CLASSICS.map((c) => (
						<tr key={c.zh}>
							<td className='px-4 py-2 whitespace-nowrap'>
								<span lang='zh' className='text-gray-900'>
									{c.zh}
								</span>{' '}
								— <em>{c.py}</em>
							</td>
							<td className='px-4 py-2'>{c.en}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
		<P>
			The significance of these texts within Song Style lies not simply in
			their preservation, but in their integration into the training methods of
			Xingyiquan.
		</P>
		<P>
			Later historical accounts describe Song instructing Sun Lutang in the
			principles of the Neigong Jing and the cultivation of{' '}
			<Term zh='炼神还虚' py='liàn shén huán xū' /> — refining Shen and
			returning to emptiness.
		</P>
		<P>
			Within the Song Style tradition, the classics provide a theoretical
			foundation for the organization of the body, the cultivation and
			employment of Jin, and the development of martial skill. Their principles
			are expressed through standing practice, stepping, individual boxing
			methods, routines, and combative application.
		</P>
		<P>
			Song's legacy in this respect is the preservation of a relationship
			between classical knowledge and physical attainment, wherein the
			literature of the art informs its practice rather than existing
			independently of it.
		</P>
	</div>
);

export default SongShirongBio;
