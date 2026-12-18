import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Trophy } from 'lucide-react';
import { cardVariants, fadeInUp, staggerContainer } from './motionVariants';
import { useAlignRows } from '../../utils/useAlignRows';

/**
 * The two arts taught (Song style Xingyiquan and Chen style Taijiquan
 * Practical Method): each card shows its teachers and curriculum, and its
 * subtitle flips to a description and a video. On Classes & Courses.
 */
const InternalArts = () => {
	const [showSongLineage, setShowSongLineage] = useState(true);
	const [showChenLineage, setShowChenLineage] = useState(true);
	// Both cards always the same height, also when stacked on a phone
	const gridRef = useAlignRows({ acrossRows: true });

	return (
		<div className='pb-16 px-2 sm:px-4 lg:px-6'>
			<div className='max-w-8xl mx-auto'>
							<motion.div
								className='text-center mb-16'
								initial='hidden'
								whileInView='visible'
								viewport={{ once: true, amount: 0.3 }}
								variants={fadeInUp}
							>
								<h2 className='text-3xl md:text-4xl font-bold mb-4 text-gray-900'>
									The Internal Arts We Study
								</h2>
								<p className='text-xl text-gray-600 max-w-3xl mx-auto'>
									Each art offers a unique pathway to understanding internal power
									and human potential
								</p>
							</motion.div>

							<motion.div
								ref={gridRef}
								className='grid grid-cols-1 md:grid-cols-2 gap-12 max-w-7xl mx-auto'
								initial='hidden'
								whileInView='visible'
								viewport={{ once: true, amount: 0.3 }}
								variants={staggerContainer}
							>
								{[
									{
										title: 'Song Style Xingyiquan',
										subtitle: 'The Art of Form and Intent',
										description:
											'Raphael Smith is a fifth-generation inheritor of Song-style Xingyiquan, founded by Song Shirong (1849–1927) in Taigu, Shanxi, and known for pairing its boxing with the Four Classics of Internal Work.',
										icon: <Trophy className='w-8 h-8 text-secondary-500' />,
										features: [
											'Animal Forms',
											'Five Elements',
											'Linear Power',
											'Mind-Body Unity',
										],
										videoId: 'oFDnPytpIZ8',
									},
									{
										title: 'Chen Style Taijiquan',
										subtitle: 'Practical Method',
										description:
											'Ancient art emphasizing the interplay of softness and hardness, combining martial application with health cultivation.',
										icon: <Star className='w-8 h-8 text-secondary-500' />,
										features: [
											'Yin/Yang Theory',
											'Spiral Power',
											'Health Benefits',
											'Practical Application',
										],
										videoId: 'j-p7gfqST2g',
									},
								].map((art, index) => (
									<motion.div
										key={index}
										data-align-card
										data-align='card'
										className='flex flex-col bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-all duration-300'
										variants={cardVariants}
										whileHover='hover'
									>
										<div className='mb-4'>
											<h3 className='text-xl font-semibold text-gray-900'>
												{art.title}
											</h3>
											<p
												className={`text-secondary-600 text-sm ${
													art.title === 'Song Style Xingyiquan' ||
													art.title === 'Chen Style Taijiquan'
														? 'cursor-pointer hover:text-secondary-800 transition-colors'
														: ''
												}`}
												onClick={() => {
													if (art.title === 'Song Style Xingyiquan') {
														setShowSongLineage(!showSongLineage);
													} else if (art.title === 'Chen Style Taijiquan') {
														setShowChenLineage(!showChenLineage);
													}
												}}
											>
												{(art.title === 'Song Style Xingyiquan' && showSongLineage) ||
												(art.title === 'Chen Style Taijiquan' && showChenLineage)
													? art.subtitle
													: 'Back'}
											</p>
										</div>
										{art.title === 'Song Style Xingyiquan' && showSongLineage ? (
											<div className='flex-1 flex flex-col space-y-6'>
												{/* Avatar Images */}
												<div className='flex justify-center space-x-8'>
													<Link
														to='/lineage/song-shirong'
														onClick={(e) => e.stopPropagation()}
														className='group block text-center'
													>
														<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto ring-2 ring-transparent group-hover:ring-secondary-500 transition'>
															<img
																src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/songshirong_pyl41q.jpg'
																alt='Song Shirong'
																className='w-full h-full object-cover'
															/>
														</div>
														<p className='text-sm font-semibold text-gray-900 group-hover:text-secondary-600'>
															Song Shirong (<em>Sòng Shìróng</em>, <span lang='zh'>宋世荣</span>)
														</p>
														<p className='text-xs text-gray-600'>
															(1849–1927) founder
														</p>
													</Link>
													<Link
														to='/lineage/li-yujie'
														onClick={(e) => e.stopPropagation()}
														className='group block text-center'
													>
														<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto ring-2 ring-transparent group-hover:ring-secondary-500 transition'>
															<img
																src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753329439/liyujie_ldckn4.webp'
																alt='Master Li Yujie'
																className='w-full h-full object-cover'
															/>
														</div>
														<p className='text-sm font-semibold text-gray-900 group-hover:text-secondary-600'>
															Li Yujie (<em>Lǐ Yǔjié</em>, <span lang='zh'>李雨洁</span>)
														</p>
														<p className='text-xs text-gray-600'>
															(1973 – ) Fourth-Generation Inheritor
														</p>
														<p className='text-xs text-secondary-600 mt-1 group-hover:underline'>
															Read biography
														</p>
													</Link>
												</div>

												{/* Lineage Description */}
												<div className='flex-1 flex flex-col text-left text-gray-700 leading-relaxed'>
													<p className='mb-4'>
														Our curriculum is passed down from Song Shirong (<em>Sòng Shìróng</em>, <span lang='zh'>宋世荣</span>) through
														Song Huchen (<em>Sòng Hǔchén</em>, <span lang='zh'>宋虎臣</span>), Li Xuzhou (<em>Lǐ Xùzhōu</em>, <span lang='zh'>李旭周</span>) and Xu
														Fanzeng (<em>Xǔ Fánzēng</em>, <span lang='zh'>许繁曾</span>) to Li Yujie (<em>Lǐ Yǔjié</em>,{' '}
														<span lang='zh'>李雨洁</span>), and her student
														Raphael Smith (<em>Shǐ Lèfēi</em>, <span lang='zh'>史乐飞</span>). It includes:
													</p>
													<ul className='mb-4 space-y-2 text-sm'>
														<li>
															• Three-Body Standing Posture (<em>sān tǐ shì</em>, <span lang='zh'>三体式</span>)
														</li>
														<li>
															• Root-Drilling Internal Skill (<em>pán gēn nèigōng</em>,{' '}
															<span lang='zh'>盘根内功</span>)
														</li>
														<li>
															• Five Element Fists (<em>wǔxíng quán</em>, <span lang='zh'>五行拳</span>): Splitting (
															<em>pī</em>, <span lang='zh'>劈</span>), Drilling (<em>zuān</em>,{' '}
															<span lang='zh'>钻</span>), Crushing (<em>bēng</em>, <span lang='zh'>崩</span>),
															Pounding (<em>pào</em>, <span lang='zh'>炮</span>), Crossing (<em>héng</em>,{' '}
															<span lang='zh'>横</span>)
														</li>
														<li>
															• Twelve Animal Forms (<em>shí'èr xíng</em>, <span lang='zh'>十二形</span>)
														</li>
														<li>
															• 3.5-meter Long Spear (<em>dà qiāng</em>, <span lang='zh'>大枪</span>)
														</li>
														<li>
															• Lin-horn Sabers (<em>línjiǎo dāo</em>, <span lang='zh'>麟角刀</span>)
														</li>
													</ul>
													<p>
														Song-style Xingyiquan (<em>Sòngshì Xíngyìquán</em>, <span lang='zh'>宋氏形意拳</span>) is a method of advancing.
														Force is taken from the ground and issued into an opponent until his root is severed, his
														force conquered and his spirit broken. It follows the Four Classics of Internal
														Training, which set out what the body and its force must be (Neigong Jing, <span lang='zh'>内功经</span>),
														the condition of each body part (Nagua Jing, <span lang='zh'>纳卦经</span>), how an opponent is
														struck (Shenyun Jing, <span lang='zh'>神运经</span>) and how to fight low (Dilong Jing,{' '}
														<span lang='zh'>地龙经</span>). Skill is proven on a partner.
													</p>
													<Link to='/lineage' className='self-start mt-auto pt-4 text-secondary-700 font-medium underline hover:text-secondary-800'>
														Song style Xingyiquan lineage
													</Link>
												</div>
											</div>
										) : art.title === 'Chen Style Taijiquan' && showChenLineage ? (
											<div className='flex-1 flex flex-col space-y-6'>
												{/* Avatar Images */}
												<div className='flex justify-center space-x-8'>
													<Link
														to='/lineage/chen-taijiquan-practical-method'
														onClick={(e) => e.stopPropagation()}
														className='group block text-center'
													>
														<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto ring-2 ring-transparent group-hover:ring-secondary-500 transition'>
															<img
																src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/chenwangting_uvrdbl.jpg'
																alt='Chen Wangting'
																className='w-full h-full object-cover'
															/>
														</div>
														<p className='text-sm font-semibold text-gray-900'>
															Chen Wangting (<em>Chén Wángtíng</em>, <span lang='zh'>陈王廷</span>)
														</p>
														<p className='text-xs text-gray-600'>
															(1580–1660) founder
														</p>
													</Link>
													<Link
														to='/lineage/chen-taijiquan-practical-method'
														onClick={(e) => e.stopPropagation()}
														className='group block text-center'
													>
														<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto ring-2 ring-transparent group-hover:ring-secondary-500 transition'>
															<img
																src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753331461/MasterJeong_pivfzu.jpg'
																alt='Master Jeong'
																className='w-full h-full object-cover'
															/>
														</div>
														<p className='text-sm font-semibold text-gray-900'>
															Jeong Won-il (<span lang='ko'>정원일</span>)
														</p>
														<p className='text-xs text-gray-600'>
															Chinese name Zheng Yuanyi (<em>Zhèng Yuǎnyī</em>, <span lang='zh'>郑远一</span>). Direct student of Fan Dechen
														</p>
													</Link>
												</div>

												{/* Lineage Description */}
												<div className='flex-1 flex flex-col text-left text-gray-700 leading-relaxed'>
													<p className='mb-4'>
														Our foundation has been given permission to teach Chen-style Taijiquan Practical Method (<em>Chénshì Tàijíquán Shíyòng Quánfǎ</em>, <span lang='zh'>陈式太极拳实用拳法</span>), as passed down from Chen Fake (<em>Chén Fākē</em>, <span lang='zh'>陈发科</span>) through Hong Junsheng (<em>Hóng Jūnshēng</em>, <span lang='zh'>洪均生</span>), and maintained in Korea by Jeong Won-il (<span lang='ko'>정원일</span>; <em>Zhèng Yuǎnyī</em>, <span lang='zh'>郑远一</span>), a direct student of Fan Dechen (<em>Fàn Déchén</em>, <span lang='zh'>范德臣</span>). This system preserves the original martial mechanics and internal logic of classical Chen Taiji and includes:
													</p>
													<ul className='mb-4 space-y-2 text-sm'>
														<li>
															• Standing Meditation (<em>zhàn zhuāng</em>, <span lang='zh'>站桩</span>) for Rooting and Structural Integrity
														</li>
														<li>
															• Positive and Negative Circles (<em>zhèng fǎn quān</em>, <span lang='zh'>正反圈</span>) for Silk-Reeling Mechanics
														</li>
														<li>
															• First Routine (<em>yī lù</em>, <span lang='zh'>一路</span>): 81 Postures focusing on internal structure and rotation
														</li>
														<li>
															• Second Routine (<em>èr lù</em>, <span lang='zh'>二路</span>), Cannon Fist (<em>pào chuí</em>, <span lang='zh'>炮锤</span>): explosive power (<em>fājìn</em>, <span lang='zh'>发劲</span>) and martial strategy
														</li>
														<li>
															• Push Hands (<em>tuīshǒu</em>, <span lang='zh'>推手</span>): listening energy, structure testing, and application
														</li>
													</ul>
													<p>
														Chen-style Practical Method (<em>Chénshì Shíyòng Quánfǎ</em>, <span lang='zh'>陈式实用拳法</span>) is a methodical and combat-effective system of internal martial arts. It emphasizes precise body mechanics, Yin–Yang separation, spiraling force, and structure-based movement. Rooted in tradition and refined through practical training, it offers one of the clearest paths to authentic internal skill.
													</p>
													<Link
														to='/lineage/chen-taijiquan-practical-method'
														className='self-start mt-auto pt-4 text-secondary-700 font-medium underline hover:text-secondary-800'
													>
														Chen style Taijiquan Practical Method lineage
													</Link>
												</div>
											</div>
										) : (
											<>
												<p className='text-gray-600 mb-6'>{art.description}</p>

												{/* YouTube Video */}
												<div className='aspect-video rounded-lg overflow-hidden bg-black'>
													<iframe
														src={`https://www.youtube.com/embed/${art.videoId}`}
														title={`${art.title} demonstration`}
														frameBorder='0'
														allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
														allowFullScreen
														className='w-full h-full'
													></iframe>
												</div>
											</>
										)}
									</motion.div>
								))}
							</motion.div>
			</div>
		</div>
	);
};

export default InternalArts;
