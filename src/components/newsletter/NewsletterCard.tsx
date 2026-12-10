import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import NewsletterSignup from './NewsletterSignup';
import { useAuth } from '../../contexts/AuthContext';

interface Props {
	/** Recorded with the subscriber, e.g. 'article-22' or 'media' */
	source: string;
	heading?: string;
}

/**
 * Sidebar widget: newsletter sign-up plus a link to create a free E-Learning
 * account (opens the sign-up form). Used beside articles and on /media.
 *
 * Articles carry their own <style> with bare h2/p/a rules that apply
 * page-wide, so every element here sets its look explicitly.
 */
const NewsletterCard = ({ source, heading = 'Get new articles by email' }: Props) => {
	const { isAuthenticated } = useAuth();

	return (
		<div className='rounded-lg bg-white border border-gray-200 shadow-sm p-6 font-sans'>
			<p className='m-0 mb-2 p-0 indent-0 text-left text-xs font-semibold uppercase tracking-wider text-secondary-600'>
				Newsletter
			</p>
			<h2 className='m-0 mb-2 p-0 border-0 bg-none bg-transparent text-left text-xl leading-snug font-bold tracking-normal text-gray-900 font-sans before:content-none after:content-none'>
				{heading}
			</h2>
			<NewsletterSignup variant='card' source={source} />

			<div className='mt-6 pt-5 border-t border-gray-200'>
				<p className='m-0 mb-2 p-0 indent-0 text-left text-xs font-semibold uppercase tracking-wider text-secondary-600'>
					Online learning
				</p>
				<p className='m-0 mb-3 p-0 indent-0 text-left text-sm leading-relaxed text-gray-600'>
					Video courses and a student community, at your own pace.
				</p>
				<Link
					to={isAuthenticated ? '/app' : '/app/login?signup'}
					className='inline-flex items-center gap-1.5 m-0 p-0 border-0 bg-none bg-transparent text-sm font-semibold text-secondary-600 hover:text-secondary-700 no-underline hover:underline font-sans'
				>
					{isAuthenticated ? 'Go to E-Learning' : 'Create a free account'}
					<ArrowRight className='w-4 h-4' />
				</Link>
			</div>
		</div>
	);
};

export default NewsletterCard;
