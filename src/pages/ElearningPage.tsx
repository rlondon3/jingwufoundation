import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, LogIn, MessageCircle, PlayCircle } from 'lucide-react';
import Seo from '../components/seo/Seo';
import PlanCards from '../components/elearning/PlanCards';
import PlatformReviewsSection from '../components/elearning/PlatformReviewsSection';
import { useAuth } from '../contexts/AuthContext';

const HIGHLIGHTS = [
	{ icon: GraduationCap, title: 'Structured courses', text: 'Step-by-step courses, organized into modules and lessons you can follow at your own pace.' },
	{ icon: PlayCircle, title: 'Video Series', text: 'Weekly video lessons you train along with, from fundamentals onward. The first videos of every Series are free.' },
	{ icon: BookOpen, title: 'Ebooks', text: 'Read the Jing Wu Pai ebooks online, wherever you train.' },
	{ icon: MessageCircle, title: 'Feedback from your instructor', text: 'Ask your questions and send practice videos for review.' },
];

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
					</div>
				</div>
			</div>

			<div className='mx-auto max-w-6xl px-4 pt-16'>
				<h2 className='m-0 text-center text-3xl font-bold text-gray-900 md:text-4xl'>Traditional internal martial arts, taught online</h2>
				<p className='m-0 mx-auto mt-4 max-w-3xl text-center text-lg text-gray-700'>
					Learn Xingyiquan, Taijiquan and Neigong with Raphael Smith and the Jing Wu Foundation, wherever you are. Study at your own
					pace, and get real feedback from your instructor along the way.
				</p>
				<div className='mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
					{HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
						<div key={title} className='text-center'>
							<span className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary-100'>
								<Icon className='h-6 w-6 text-secondary-700' />
							</span>
							<p className='m-0 mt-3 font-semibold text-gray-900'>{title}</p>
							<p className='m-0 mt-1 text-sm text-gray-600'>{text}</p>
						</div>
					))}
				</div>
			</div>

			<div className='mx-auto max-w-6xl px-4 py-16'>
				<h2 className='m-0 mb-8 text-center text-2xl font-bold text-gray-900'>Choose how you train</h2>
				<PlanCards />
			</div>

			<PlatformReviewsSection />
		</div>
	);
};

export default ElearningPage;
