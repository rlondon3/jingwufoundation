import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, ArrowRight, RotateCcw, ChevronLeft } from 'lucide-react';
import ConfirmDialog from '../ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import courseService from '../../services/courseService';

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface QuizPlayerProps {
  questions: Question[];
  userId: string;
  lessonId: string;
  onComplete: (score: number) => void;
  initialState?: {
    selectedAnswers: (number | null)[];
    showResults: boolean;
    answers: boolean[];
    quizCompleted: boolean;
    score: number;
  };
  isAdmin?: boolean;
}

const QuizPlayer = ({ questions, userId, lessonId, onComplete, initialState, isAdmin = false }: QuizPlayerProps) => {
  const { showToast } = useToast();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>(
    initialState?.selectedAnswers || Array(questions.length).fill(null)
  );
  const [showResults, setShowResults] = useState(initialState?.showResults || false);
  const [answers, setAnswers] = useState<boolean[]>(initialState?.answers || []);
  const [quizCompleted, setQuizCompleted] = useState(initialState?.quizCompleted || false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [quizScore, setQuizScore] = useState(initialState?.score || 0);

  const handleAnswerSelect = (index: number) => {
    const newSelectedAnswers = [...selectedAnswers];
    newSelectedAnswers[currentQuestion] = index;
    setSelectedAnswers(newSelectedAnswers);
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handleSubmitQuiz = () => {
    setShowConfirmDialog(true);
  };

  const handleConfirmSubmit = async () => {
    setShowConfirmDialog(false);
    
    const newAnswers = selectedAnswers.map((selectedAnswer, index) => {
      if (selectedAnswer === null) return false;
      return selectedAnswer === questions[index].correctAnswer;
    });
    
    setAnswers(newAnswers);
    setShowResults(false); // Show completion screen first, not results
    
    const score = (newAnswers.filter(Boolean).length / questions.length) * 100;
    setQuizScore(score);
    setQuizCompleted(true);

    // For admin users, skip database save but show UI feedback
    if (isAdmin) {
      showToast(`Quiz completed with ${score.toFixed(0)}% (Admin Preview - not saved)`, 'info');
      onComplete(score);
      return;
    }

    // Submit quiz responses to backend for regular users
    try {
      const responses = selectedAnswers.map((selectedAnswer, index) => ({
        question_id: questions[index].id,
        question_text: questions[index].text,
        user_answer: selectedAnswer || 0,
        correct_answer: questions[index].correctAnswer,
        is_correct: selectedAnswer === questions[index].correctAnswer
      }));

      await courseService.submitQuiz(userId, lessonId, responses, score);
      showToast(`Quiz completed with ${score.toFixed(0)}%!`, 'success');
    } catch (error) {
      console.error('Error submitting quiz:', error);
      showToast('Quiz completed but failed to save results. Please try again.', 'error');
      // Continue with local completion even if backend fails
    }
    
    onComplete(score);
  };

  const handleCancelSubmit = () => {
    setShowConfirmDialog(false);
  };

  const handleRetry = () => {
    setCurrentQuestion(0);
    setSelectedAnswers(Array(questions.length).fill(null));
    setShowResults(false);
    setAnswers([]);
    setQuizCompleted(false);
  };

  if (quizCompleted && !showResults) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
        <h2 className="text-2xl font-bold mb-4 text-gray-900">Quiz Completed!</h2>
        <div className="text-6xl font-bold mb-4 text-blue-600">{Math.round(quizScore)}%</div>
        <p className="text-gray-600 mb-6">
          You got {answers.filter(Boolean).length} out of {questions.length} questions correct
        </p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => setShowResults(true)}
            className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Review Answers
          </button>
          <button
            onClick={handleRetry}
            className="flex items-center justify-center gap-2 bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-900">Question {currentQuestion + 1} of {questions.length}</h2>
          <div className="flex gap-2">
            {questions.map((_, index) => (
              <div
                key={index}
                className={`w-2.5 h-2.5 rounded-full transition-colors ${
                  index === currentQuestion
                    ? 'bg-blue-500'
                    : selectedAnswers[index] !== null
                    ? 'bg-green-400'
                    : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="p-6">
        <p className="text-gray-900 font-medium mb-6 leading-relaxed">{question.text}</p>

        <div className="space-y-3">
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswerSelect(index)}
              className={`w-full p-4 rounded-lg transition-all duration-200 text-left group ${
                selectedAnswers[currentQuestion] === index
                  ? showResults
                    ? index === question.correctAnswer
                      ? 'bg-green-50 shadow-sm'
                      : 'bg-red-50 shadow-sm'
                    : 'bg-blue-50 shadow-sm'
                  : showResults && index === question.correctAnswer
                  ? 'bg-green-50 shadow-sm'
                  : 'hover:bg-gray-50 hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                    selectedAnswers[currentQuestion] === index
                      ? showResults
                        ? index === question.correctAnswer
                          ? 'bg-green-500'
                          : 'bg-red-500'
                        : 'bg-blue-500'
                      : showResults && index === question.correctAnswer
                      ? 'bg-green-500'
                      : 'bg-gray-300 group-hover:bg-gray-400'
                  }`}>
                    {(selectedAnswers[currentQuestion] === index || (showResults && index === question.correctAnswer)) && (
                      <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                    )}
                  </div>
                  <span className="text-gray-900">{option}</span>
                </div>
                {showResults && index === question.correctAnswer && (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}
                {showResults && selectedAnswers[currentQuestion] === index && index !== question.correctAnswer && (
                  <XCircle className="w-5 h-5 text-red-500" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {showResults && (
        <div className="mx-6 mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-blue-800 text-sm leading-relaxed">
            <span className="font-medium">Explanation:</span> {question.explanation}
          </p>
        </div>
      )}

      <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentQuestion(currentQuestion - 1)}
            disabled={currentQuestion === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              currentQuestion === 0
                ? 'text-gray-400 cursor-not-allowed'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          
          <div className="flex gap-3">
            {currentQuestion < questions.length - 1 && (
              <button
                onClick={handleNext}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            
            {currentQuestion === questions.length - 1 && !showResults && (
              <button
                onClick={handleSubmitQuiz}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
              >
                Submit Quiz
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="Submit Quiz"
        message="Are you sure you want to submit your quiz? You won't be able to change your answers after submission."
        confirmText="Submit"
        cancelText="Cancel"
        onConfirm={handleConfirmSubmit}
        onCancel={handleCancelSubmit}
        variant="info"
      />
    </div>
  );
};

export default QuizPlayer;