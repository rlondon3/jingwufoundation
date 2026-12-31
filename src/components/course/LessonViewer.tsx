import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import type { Lesson } from '../../types';
import QuizPlayer from '../lessons/QuizPlayer';
import { youtubeIdFrom } from '../../content/media';
import courseService from '../../services/courseService';
import { safeHtml } from '../../utils/safeHtml';
import api from '../../services/api';
import { useRefreshingVideo } from '../media/useRefreshingVideo';

// Component to handle both HTML and plain text content for articles
const ArticleContent = ({ content }: { content: string }) => {
	// Check if content contains HTML tags
	const isHtml = /<[a-z][\s\S]*>/i.test(content);

	if (isHtml) {
		// Render HTML content safely
		return (
			<div
				className='article-content prose prose-lg max-w-none text-gray-700'
				dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
				style={{
					lineHeight: '1.8',
					fontSize: '16px',
				}}
			/>
		);
	} else {
		// Render plain text with preserved formatting
		return (
			<div className='whitespace-pre-wrap text-gray-700 leading-relaxed text-lg'>
				{content}
			</div>
		);
	}
};

interface LessonViewerProps {
	lesson: Lesson;
	userId: string;
	/** e.g. "Module 2 · Lesson 5 of 12" */
	position?: string;
	nextTitle?: string;
	/** Mark complete, then go on to the next lesson */
	onCompleteAndContinue: () => void;
	onNext?: () => void;
	onPrevious?: () => void;
	onMarkComplete: (lessonId: string) => void;
	hasNext: boolean;
	hasPrevious: boolean;
	isAdmin?: boolean;
}

const LessonViewer = ({
	lesson,
	userId,
	position,
	nextTitle,
	onCompleteAndContinue,
	onNext,
	onPrevious,
	onMarkComplete,
	hasNext,
	hasPrevious,
	isAdmin = false,
}: LessonViewerProps) => {
	const [quizCompleted, setQuizCompleted] = useState(false);
	const [quizState, setQuizState] = useState<{
		selectedAnswers: (number | null)[];
		showResults: boolean;
		answers: boolean[];
		quizCompleted: boolean;
		score: number;
	} | null>(null);
	const [loadingQuizState, setLoadingQuizState] = useState(true);
	const contentRef = useRef<HTMLDivElement>(null);

	// Auto-complete article lessons once the reader reaches the end of the article
	useEffect(() => {
		if (lesson.completed || lesson.type !== 'article' || !contentRef.current) return;
		// A short article is on screen at once: give it a few seconds' reading first
		const opened = Date.now();
		let atEnd = false;
		let done = false;
		const tryMark = () => {
			if (!done && atEnd && Date.now() - opened >= 8000) {
				done = true;
				onMarkComplete(lesson.id);
			}
		};
		const observer = new IntersectionObserver((entries) => {
			atEnd = entries.some((e) => e.isIntersecting);
			tryMark();
		});
		observer.observe(contentRef.current);
		const timer = setTimeout(tryMark, 8000);
		return () => {
			observer.disconnect();
			clearTimeout(timer);
		};
	}, [lesson.id, lesson.completed, lesson.type, onMarkComplete]);

	// Auto-complete video lessons once 85% of the video has been watched.
	// Only time actually played counts, so skipping ahead to the end doesn't.
	const WATCHED_SHARE = 0.85;
	const watch = useRef({ last: -1, seconds: 0, done: false });
	useEffect(() => {
		watch.current = { last: -1, seconds: 0, done: false };
	}, [lesson.id]);
	const onPlayedTo = (time: number, duration: number) => {
		const w = watch.current;
		if (w.done || lesson.completed || lesson.type !== 'video' || !(duration > 0)) return;
		const step = time - w.last;
		if (w.last >= 0 && step > 0 && step <= 2) w.seconds += step; // normal playback, not a jump
		w.last = time;
		if (w.seconds >= duration * WATCHED_SHARE) {
			w.done = true;
			onMarkComplete(lesson.id);
		}
	};

	// A private video's play link runs out after 20 minutes: the player gets a fresh one
	// (students get the link as the video's address; admins also get it as playUrl)
	const privateLink = /^https:\/\/api\.cloudinary\.com\/v1_1\/[^/]+\/video\/download\?/.test(
		lesson.content.playUrl || lesson.content.videoUrl || ''
	);
	const video = useRefreshingVideo(
		lesson.content.playUrl || lesson.content.videoUrl,
		privateLink
			? async () => ((await api.get(`/lessons/${lesson.id}/play-url`)).data as { play_url?: string }).play_url
			: undefined
	);

	// YouTube: its player reports its time to the page once asked to
	const ytRef = useRef<HTMLIFrameElement>(null);
	const youtubeId = lesson.type === 'video' ? youtubeIdFrom(lesson.content.videoUrl) : null;
	useEffect(() => {
		if (!youtubeId) return;
		const onMessage = (e: MessageEvent) => {
			if (e.source !== ytRef.current?.contentWindow) return;
			if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
			let data: { event?: string; info?: { currentTime?: number; duration?: number } };
			try {
				data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
			} catch {
				return;
			}
			const info = data?.event === 'infoDelivery' ? data.info : null;
			if (info && typeof info.currentTime === 'number') {
				const w = watch.current as typeof watch.current & { duration?: number };
				if (typeof info.duration === 'number') w.duration = info.duration;
				onPlayedTo(info.currentTime, w.duration || 0);
			}
		};
		window.addEventListener('message', onMessage);
		return () => window.removeEventListener('message', onMessage);
	}, [youtubeId, lesson.completed]); // eslint-disable-line react-hooks/exhaustive-deps
	const listenToYoutube = () => {
		ytRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: lesson.id }), '*');
	};

	// Load quiz responses when lesson opens (for quiz lessons)
	useEffect(() => {
		if (
			lesson.type === 'quiz' &&
			lesson.content.questions &&
			lesson.content.questions.length > 0
		) {
			loadQuizResponses();
		} else {
			setLoadingQuizState(false);
		}
	}, [lesson.id, lesson.type]);

	const loadQuizResponses = async () => {
		try {
			const responses = await courseService.getQuizResponses(userId, lesson.id);

			if (responses.length > 0) {
				// Get the latest attempt
				const latestAttempt = Math.max(
					...responses.map((r) => r.attempt_number)
				);
				const latestResponses = responses.filter(
					(r) => r.attempt_number === latestAttempt
				);

				// Convert backend responses to quiz state format
				const selectedAnswers = new Array(lesson.content.questions!.length).fill(
					null
				);
				const answers = new Array(lesson.content.questions!.length).fill(false);
				let score = 0;
				let correctCount = 0;

				latestResponses.forEach((response) => {
					const questionIndex = lesson.content.questions!.findIndex(
						(q) => q.id === response.question_id
					);
					if (questionIndex !== -1) {
						selectedAnswers[questionIndex] = parseInt(response.user_answer);
						answers[questionIndex] = response.is_correct;
						if (response.is_correct) correctCount++;
					}
				});

				score = (correctCount / lesson.content.questions!.length) * 100;

				setQuizState({
					selectedAnswers,
					showResults: false, // Start with completion screen, not results
					answers,
					quizCompleted: true,
					score,
				});

				setQuizCompleted(true);
			}
		} catch (error) {
			console.error('Error loading quiz responses:', error);
		} finally {
			setLoadingQuizState(false);
		}
	};

	const handleQuizComplete = () => {
		setQuizCompleted(true);
		// Auto-mark lesson as complete when quiz is finished
		onMarkComplete(lesson.id);
	};

	const renderLessonContent = () => {
		switch (lesson.type) {
			case 'video':
				return (
					<div className='space-y-4'>
						{youtubeId ? (
							<div className='aspect-video bg-black rounded-lg overflow-hidden'>
								<iframe
									ref={ytRef}
									onLoad={listenToYoutube}
									src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
									title={lesson.title}
									allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
									allowFullScreen
									className='w-full h-full border-0'
								/>
							</div>
						) : lesson.content.videoUrl ? (
							<div className='aspect-video bg-black rounded-lg overflow-hidden'>
								<video
									controls
									playsInline
									preload='metadata'
									controlsList='nodownload'
									onContextMenu={(e) => e.preventDefault()}
									className='w-full h-full'
									onTimeUpdate={(e) => onPlayedTo(e.currentTarget.currentTime, e.currentTarget.duration)}
									{...video}
								>
									Your browser does not support the video tag.
								</video>
							</div>
						) : (
							<div className='aspect-video bg-gray-100 rounded-lg flex items-center justify-center'>
								<p className='text-gray-500'>No video URL provided</p>
							</div>
						)}
					</div>
				);

			case 'article':
				return (
					<div className='bg-white border border-gray-200 rounded-xl p-5 sm:p-8'>
						{lesson.content.text ? (
							<ArticleContent content={lesson.content.text} />
						) : (
							<p className='text-gray-500'>No article content available</p>
						)}
						<div ref={contentRef} aria-hidden='true' />
					</div>
				);

			case 'quiz':
				return (
					<div className='bg-white border border-gray-200 rounded-xl p-5 sm:p-8 space-y-6'>
						{loadingQuizState ? (
							<div className='flex justify-center items-center p-8'>
								<div className='text-gray-500'>Loading quiz...</div>
							</div>
						) : lesson.content.questions &&
						  lesson.content.questions.length > 0 ? (
							<QuizPlayer
								questions={lesson.content.questions.map((q: any) => ({
									id: q.id || Math.random().toString(),
									text: q.question || q.text,
									options: q.options || [],
									correctAnswer: q.correctAnswer || 0,
									explanation: q.explanation || '',
								}))}
								userId={userId}
								lessonId={lesson.id}
								onComplete={handleQuizComplete}
								initialState={quizState ?? undefined}
								isAdmin={isAdmin}
							/>
						) : (
							<p className='text-gray-500'>No quiz questions available</p>
						)}
					</div>
				);

			default:
				return <p className='text-gray-500'>Unknown lesson type</p>;
		}
	};

	const navButton =
		'inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg border border-primary-200 bg-white text-primary-800 hover:bg-primary-50 disabled:opacity-40 disabled:cursor-not-allowed';

	return (
		<div className='space-y-4'>
			{renderLessonContent()}

			<div className='flex flex-wrap items-center gap-3'>
				<div className='flex-1 min-w-[240px]'>
					{position && <p className='m-0 text-sm text-gray-500'>{position}</p>}
					<h1 className='m-0 mt-1 text-xl md:text-2xl font-semibold text-gray-900 flex items-center gap-2'>
						{lesson.title}
						{lesson.completed && <CheckCircle className='w-5 h-5 text-green-600 shrink-0' aria-label='Completed' />}
					</h1>
				</div>
				<div className='flex flex-wrap gap-2'>
					<button onClick={onPrevious} disabled={!hasPrevious} className={navButton}>
						<ChevronLeft className='w-4 h-4' />
						<span className='sr-only sm:not-sr-only'>Previous</span>
					</button>
					{lesson.completed ? (
						<span className='inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg border border-green-300 bg-green-50 text-green-700 font-medium'>
							<CheckCircle className='w-4 h-4' />
							Completed
						</span>
					) : lesson.type === 'quiz' && !quizCompleted ? (
						<span className='inline-flex items-center px-4 min-h-[44px] rounded-lg bg-gray-100 text-gray-500 text-sm'>
							Finish the quiz to complete it
						</span>
					) : (
						<button
							onClick={onCompleteAndContinue}
							className='px-4 min-h-[44px] rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700'
						>
							{hasNext ? (
								<>
									<span className='sm:hidden'>Complete</span>
									<span className='hidden sm:inline'>Complete and continue</span>
								</>
							) : (
								'Mark complete'
							)}
						</button>
					)}
					<button
						onClick={onNext}
						disabled={!hasNext}
						className='inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-40 disabled:cursor-not-allowed'
					>
						Next
						<ChevronRight className='w-4 h-4' />
					</button>
				</div>
			</div>
			{hasNext && nextTitle && <p className='m-0 text-sm text-gray-500'>Up next: {nextTitle}</p>}
		</div>
	);
};

export default LessonViewer;
