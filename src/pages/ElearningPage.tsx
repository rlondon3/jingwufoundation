import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import Seo from '../components/seo/Seo';
import PlanCards from '../components/elearning/PlanCards';
import PlatformReviewsSection from '../components/elearning/PlatformReviewsSection';
import { useAuth } from '../contexts/AuthContext';

const heroImg = 'https://res.cloudinary.com/dvao1isqe/image/upload/f_auto,q_auto,w_1920/v1753240644/bannerImg_evpbgm.jpg';

/** /elearning: what Jing Wu Pai E-Learning offers, the plans, and members' reviews */
const ElearningPage = () => {
	const { isAuthenticated } = useAuth();
	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/elearning' />
			<div className='relative overflow-hidden bg-stone-950'>
				<img src={heroImg} alt='' fetchPriority='high' className='absolute inset-0 h-full w-full object-cover' />
				<div className='absolute inset-0 bg-black/60' />
				<div className='relative mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center text-white'>
					<h1 className='m-0 text-4xl font-bold md:text-5xl'>Jing Wu Pai E-Learning</h1>
					<p className='m-0 mt-4 max-w-2xl text-xl text-white/90'>Train with us online. Start free, and open everything with the Series Pass.</p>
					<div className='mt-8 flex flex-wrap justify-center gap-3'>
						<Link
							to={isAuthenticated ? '/app' : '/app/login'}
							className='inline-flex items-center gap-2 rounded-lg bg-secondary-500 px-6 py-3 font-semibold text-white no-underline hover:bg-secondary-600'
						>
							<LogIn className='h-5 w-5' />
							{isAuthenticated ? 'Go to my dashboard' : 'Sign in'}
						</Link>
						{!isAuthenticated && (
							<Link
								to='/app/login?signup'
								className='rounded-lg border border-white/70 px-6 py-3 font-semibold text-white no-underline hover:bg-white/10'
							>
								Create a free account
							</Link>
						)}
					</div>
				</div>
			</div>

			<div className='mx-auto max-w-6xl px-4 py-16'>
				<PlanCards />
			</div>

			<div className='border-t border-gray-200 bg-white'>
				<div className='mx-auto max-w-6xl px-4 py-16'>
					<PlatformReviewsSection />
				</div>
			</div>
		</div>
	);
};

export default ElearningPage;
