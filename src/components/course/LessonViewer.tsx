import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import type { Lesson } from '../../types';
import QuizPlayer from '../lessons/QuizPlayer';
import { youtubeIdFrom } from '../../content/media';
import courseService from '../../services/courseService';
import { safeHtml } from '../../utils/safeHtml';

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

// Component to handle both HTML and plain text content for video lesson descriptions
const VideoLessonContent = ({ content }: { content: string }) => {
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
			<div className='whitespace-pre-wrap text-gray-700 leading-relaxed'>
				{content}
			</div>
		);
	}
};

interface LessonViewerProps {
	lesson: Lesson;
	userId: string;
	onClose: () => void;
	onNext?: () => void;
	onPrevious?: () => void;
	onMarkComplete: (lessonId: string) => void;
	hasNext: boolean;
	hasPrevious: boolean;
	isAdmin?: boolean;
}

interface QuizQuestion {
	id: string;
	text: string;
	options: string[];
	correctAnswer: number;
	explanation: string;
}

const LessonViewer = ({
	lesson,
	userId,
	onClose,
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

	// Auto-complete article lessons when user scrolls to bottom
	useEffect(() => {
		if (
			lesson.completed || 
			lesson.type !== 'article' || 
			!onMarkComplete ||
			!contentRef.current
		) {
			return;
		}

		const contentElement = contentRef.current;

		const handleScroll = () => {
			const scrollTop = contentElement.scrollTop;
			const scrollHeight = contentElement.scrollHeight;
			const clientHeight = contentElement.clientHeight;
			
			// Mark complete when user scrolls to 80% of the modal content
			if (scrollTop + clientHeight >= scrollHeight * 0.8) {
				onMarkComplete(lesson.id);
			}
		};

		contentElement.addEventListener('scroll', handleScroll);
		return () => contentElement.removeEventListener('scroll', handleScroll);
	}, [lesson.id, lesson.completed, lesson.type, onMarkComplete]);

	// Auto-complete video lessons after 2 minutes of viewing
	useEffect(() => {
		if (
			lesson.completed || 
			lesson.type !== 'video' || 
			!onMarkComplete
		) {
			return;
		}

		const timer = setTimeout(() => {
			onMarkComplete(lesson.id);
		}, 2 * 60 * 1000); // 2 minutes in milliseconds

		return () => clearTimeout(timer);
	}, [lesson.id, lesson.completed, lesson.type, onMarkComplete]);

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
				const selectedAnswers = new Array(lesson.content.questions.length).fill(
					null
				);
				const answers = new Array(lesson.content.questions.length).fill(false);
				let score = 0;
				let correctCount = 0;

				latestResponses.forEach((response) => {
					const questionIndex = lesson.content.questions.findIndex(
						(q) => q.id === response.question_id
					);
					if (questionIndex !== -1) {
						selectedAnswers[questionIndex] = parseInt(response.user_answer);
						answers[questionIndex] = response.is_correct;
						if (response.is_correct) correctCount++;
					}
				});

				score = (correctCount / lesson.content.questions.length) * 100;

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

	const handleQuizComplete = (score: number) => {
		console.log('Quiz completed with score:', score);
		setQuizCompleted(true);
		// Auto-mark lesson as complete when quiz is finished
		onMarkComplete(lesson.id);
	};

	const renderLessonContent = () => {
		switch (lesson.type) {
			case 'video':
				return (
					<div className='space-y-4'>
						{youtubeIdFrom(lesson.content.videoUrl) ? (
							<div className='aspect-video bg-black rounded-lg overflow-hidden'>
								<iframe
									src={`https://www.youtube-nocookie.com/embed/${youtubeIdFrom(lesson.content.videoUrl)}?rel=0&modestbranding=1`}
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
									src={lesson.content.playUrl || lesson.content.videoUrl}
								>
									Your browser does not support the video tag.
								</video>
							</div>
						) : (
							<div className='aspect-video bg-gray-100 rounded-lg flex items-center justify-center'>
								<p className='text-gray-500'>No video URL provided</p>
							</div>
						)}
						{lesson.content.description && (
							<div className='prose max-w-none'>
								<VideoLessonContent content={lesson.content.description} />
							</div>
						)}
					</div>
				);

			case 'article':
				return (
					<div className='prose max-w-none'>
						{lesson.content.text ? (
							<ArticleContent content={lesson.content.text} />
						) : (
							<p className='text-gray-500'>No article content available</p>
						)}
					</div>
				);

			case 'quiz':
				return (
					<div className='space-y-6'>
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
								initialState={quizState}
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

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col'>
				{/* Header */}
				<div className='flex items-center justify-between p-4 border-b border-gray-200'>
					<div className='flex items-center gap-3'>
						<h2 className='text-lg font-semibold'>{lesson.title}</h2>
						<span className='px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded uppercase'>
							{lesson.type}
						</span>
						{lesson.completed && (
							<CheckCircle className='w-5 h-5 text-green-500' />
						)}
					</div>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-6 h-6' />
					</button>
				</div>

				{/* Content */}
				<div ref={contentRef} className='flex-1 p-6 overflow-y-auto'>
					{renderLessonContent()}
				</div>

				{/* Footer */}
				<div className='flex items-center justify-between p-4 border-t border-gray-200'>
					<button
						onClick={onPrevious}
						disabled={!hasPrevious}
						className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
							hasPrevious
								? 'text-gray-700 hover:bg-gray-100'
								: 'text-gray-400 cursor-not-allowed'
						}`}
					>
						<ChevronLeft className='w-4 h-4' />
						Previous
					</button>

					<div className='flex items-center gap-3'>
						{!lesson.completed && lesson.type !== 'quiz' && (
							<button
								onClick={() => onMarkComplete(lesson.id)}
								className='px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors'
							>
								Mark as Complete
							</button>
						)}
						{!lesson.completed && lesson.type === 'quiz' && !quizCompleted && (
							<button
								disabled
								className='px-4 py-2 bg-gray-400 text-white rounded-lg cursor-not-allowed'
							>
								Complete Quiz to Mark as Done
							</button>
						)}
					</div>

					<button
						onClick={onNext}
						disabled={!hasNext}
						className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
							hasNext
								? 'text-gray-700 hover:bg-gray-100'
								: 'text-gray-400 cursor-not-allowed'
						}`}
					>
						Next
						<ChevronRight className='w-4 h-4' />
					</button>
				</div>
			</div>
		</div>
	);
};

export default LessonViewer;
