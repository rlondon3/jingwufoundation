import { Link } from 'react-router-dom';
import { RAPHAEL, SONG_CHAIN, SONG_SHIRONG, SONG_STYLE } from '../../content/songLineage';
import Named from '../common/Named';

/**
 * The plain statement and the line of transmission, as visible text near
 * the top of the lineage and profile pages (the brief's wording).
 */
export const PlainStatement = ({ className = '' }: { className?: string }) => (
	<p className={className}>
		<Named name={RAPHAEL} /> is a fifth-generation lineage holder of <Named name={SONG_STYLE} />, in
		direct transmission from <Named name={SONG_SHIRONG} />. He teaches in Shasta Lake, California,
		through the Jing Wu Foundation.
	</p>
);

/** Founder to fifth generation, as an ordered list; names link to their biographies */
const SongChain = ({ className = '' }: { className?: string }) => (
	<ol className={`space-y-1.5 ${className}`}>
		{SONG_CHAIN.map((p) => (
			<li key={p.zh} className='flex flex-wrap gap-x-2'>
				<span className='font-medium text-gray-900'>
					{p.path ? (
						<Link to={p.path} className='text-secondary-700 hover:underline'>
							<Named name={p} />
						</Link>
					) : (
						<Named name={p} />
					)}
				</span>
				<span className='text-gray-600'>· {p.generation}</span>
			</li>
		))}
	</ol>
);

export default SongChain;
