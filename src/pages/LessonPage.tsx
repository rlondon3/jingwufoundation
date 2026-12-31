/*
 * ⚠️  DEAD CODE - NOT USED IN PRODUCTION ⚠️
 * 
 * This component is leftover development code that is NOT accessible in the production app.
 * 
 * WHY THIS IS DEAD CODE:
 * - No routes defined in App.tsx that lead to this component
 * - No imports of LessonPage anywhere in the codebase
 * - Uses hardcoded MOCK_MODULES instead of real backend data
 * - Components used here (VideoPlayer, LessonSidebar) are also unused
 * 
 * HOW LESSONS ACTUALLY WORK IN PRODUCTION:
 * 1. Users navigate to: /app/course/:courseId
 * 2. This renders CoursePage.tsx which fetches real course data via courseService
 * 3. When user clicks a lesson, URL becomes: /app/course/:courseId?lesson=lessonId
 * 4. CoursePage renders LessonViewer.tsx component in a modal overlay
 * 5. LessonViewer handles video/quiz/article content with real backend integration
 * 6. Progress tracking works through LessonViewer → courseService API calls
 * 
 * SAFE TO DELETE:
 * - This entire file (LessonPage.tsx)
 * - VideoPlayer.tsx (unused)
 * - LessonSidebar.tsx (unused)
 * - Keep QuizPlayer.tsx (used by production LessonViewer)
 * 
 * PRODUCTION ARCHITECTURE:
 * CoursePage.tsx → LessonViewer.tsx → QuizPlayer.tsx → courseService → Backend API
 */

import { useState } from 'react';
import VideoPlayer from '../components/lessons/VideoPlayer';
import QuizPlayer from '../components/lessons/QuizPlayer';
import LessonSidebar from '../components/lessons/LessonSidebar';
import { useAuth } from '../contexts/AuthContext';
import { courseService } from '../services/courseService';
import type { Module } from '../types';

const MOCK_MODULES: Module[] = [
  {
    id: 'm1',
    title: 'Module 1: Fundamentals',
    description: 'Learn the basic stances and movements',
    lessons: [
      {
        id: 'l1',
        title: 'Introduction to Wing Chun',
        type: 'video',
        duration: '10:30',
        completed: true,
        content: {
          videoUrl: 'https://example.com/video1.mp4',
          description: 'An overview of Wing Chun principles'
        }
      },
      {
        id: 'l2',
        title: 'Basic Stances',
        type: 'video',
        duration: '15:45',
        completed: false,
        content: {
          videoUrl: 'https://example.com/video2.mp4',
          description: 'Learn the fundamental stances'
        }
      },
      {
        id: 'l3',
        title: 'Knowledge Check',
        type: 'quiz',
        duration: '5:00',
        completed: false,
        content: {
          questions: [
            {
              id: 'q1',
              text: 'What is the primary goal of the Wing Chun stance?',
              options: [
                'Maximum power generation',
                'Balanced structure and mobility',
                'Intimidating appearance',
                'Traditional aesthetics'
              ],
              correctAnswer: 1,
              explanation: 'The Wing Chun stance prioritizes balanced structure and mobility, allowing practitioners to both defend and attack effectively while maintaining stability.'
            },
            {
              id: 'q2',
              text: 'Which of these is NOT a core principle of Wing Chun?',
              options: [
                'Centerline theory',
                'Simultaneous attack and defense',
                'High kicks and acrobatics',
                'Economy of movement'
              ],
              correctAnswer: 2,
              explanation: 'High kicks and acrobatics are not part of traditional Wing Chun, which emphasizes efficient, direct movements and close-range combat.'
            },
            {
              id: 'q3',
              text: 'What is the purpose of chain punches in Wing Chun?',
              options: [
                'To look impressive',
                'To waste energy',
                'To maintain constant pressure',
                'To avoid blocking'
              ],
              correctAnswer: 2,
              explanation: 'Chain punches are used to maintain constant pressure on the opponent, overwhelming their defenses with a continuous stream of strikes.'
            }
          ]
        }
      }
    ]
  },
  {
    id: 'm2',
    title: 'Module 2: Hand Techniques',
    description: 'Master the essential hand movements',
    lessons: [
      {
        id: 'l4',
        title: 'Chain Punches',
        type: 'video',
        duration: '12:20',
        completed: false,
        content: {
          videoUrl: 'https://example.com/video3.mp4',
          description: 'Learn the chain punch technique'
        }
      },
      {
        id: 'l5',
        title: 'Blocking Techniques',
        type: 'article',
        duration: '8:00',
        completed: false,
        content: {
          text: 'Detailed explanation of blocking methods'
        }
      }
    ]
  }
];

const LessonPage = () => {
  const { user } = useAuth();
  // courseService types userId as string, but this page always passed the numeric id through unchanged
  const userId = user?.id as unknown as string;
  const [currentLessonId, setCurrentLessonId] = useState('l1');
  
  const currentLesson = MOCK_MODULES
    .flatMap(m => m.lessons)
    .find(l => l.id === currentLessonId);

  const handleProgress = async (progress: number) => {
    if (!user?.id || !currentLesson) return;
    
    try {
      // If video is fully watched (100% progress), mark lesson as complete
      if (progress >= 100) {
        await courseService.markLessonComplete(userId, currentLessonId);
        console.log('Lesson marked as complete');
      }
    } catch (error) {
      console.error('Error updating lesson progress:', error);
    }
  };

  const handleQuizComplete = async (score: number, responses?: any[]) => {
    if (!user?.id || !currentLesson) return;
    
    try {
      // Submit quiz responses if provided
      if (responses && Array.isArray(responses)) {
        await courseService.submitQuiz(userId, currentLessonId, responses, score);
      }
      
      // Mark lesson as complete with quiz score
      await courseService.markLessonComplete(userId, currentLessonId, score);
      console.log('Quiz completed and lesson marked as complete with score:', score);
    } catch (error) {
      console.error('Error handling quiz completion:', error);
    }
  };

  const renderLessonContent = () => {
    if (!currentLesson) return null;

    switch (currentLesson.type) {
      case 'video':
        return (
          <>
            <VideoPlayer
              src={currentLesson.content.videoUrl!}
              title={currentLesson.title}
              onProgress={handleProgress}
            />
            <div className="mt-6">
              <h1 className="text-2xl font-bold mb-2">{currentLesson.title}</h1>
              <p className="text-gray-600">{currentLesson.content.description}</p>
            </div>
          </>
        );
      case 'quiz':
        return (
          <>
            <h1 className="text-2xl font-bold mb-6">{currentLesson.title}</h1>
            <QuizPlayer
              questions={currentLesson.content.questions!}
              // This mock page never passed these (they were undefined at runtime)
              userId={undefined as unknown as string}
              lessonId={undefined as unknown as string}
              onComplete={handleQuizComplete}
            />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="ml-64 pt-16 flex">
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto">
          {renderLessonContent()}
        </div>
      </div>
      
      <LessonSidebar
        modules={MOCK_MODULES}
        currentLessonId={currentLessonId}
        onLessonSelect={setCurrentLessonId}
      />
    </div>
  );
};

export default LessonPage;