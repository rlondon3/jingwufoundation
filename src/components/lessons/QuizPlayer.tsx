import React, { useState } from 'react';
import { CheckCircle, XCircle, ArrowRight, RotateCcw } from 'lucide-react';

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface QuizPlayerProps {
  questions: Question[];
  onComplete: (score: number) => void;
}

const QuizPlayer = ({ questions, onComplete }: QuizPlayerProps) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const handleAnswerSelect = (index: number) => {
    if (selectedAnswer === null) {
      setSelectedAnswer(index);
      setShowExplanation(true);
      
      const isCorrect = index === questions[currentQuestion].correctAnswer;
      const newAnswers = [...answers];
      newAnswers[currentQuestion] = isCorrect;
      setAnswers(newAnswers);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      const score = (answers.filter(Boolean).length / questions.length) * 100;
      setQuizCompleted(true);
      onComplete(score);
    }
  };

  const handleRetry = () => {
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setAnswers([]);
    setQuizCompleted(false);
  };

  if (quizCompleted) {
    const score = (answers.filter(Boolean).length / questions.length) * 100;
    return (
      <div className="bg-white rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold mb-4">Quiz Completed!</h2>
        <div className="text-6xl font-bold mb-4 text-red-500">{Math.round(score)}%</div>
        <p className="text-gray-600 mb-6">
          You got {answers.filter(Boolean).length} out of {questions.length} questions correct
        </p>
        <button
          onClick={handleRetry}
          className="flex items-center justify-center gap-2 bg-secondary-500 text-white px-6 py-3 rounded-lg hover:bg-secondary-600 transition-colors mx-auto"
        >
          <RotateCcw className="w-5 h-5" />
          Try Again
        </button>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="bg-white rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Question {currentQuestion + 1} of {questions.length}</h2>
        <div className="flex gap-1">
          {answers.map((isCorrect, index) => (
            <div
              key={index}
              className={`w-2 h-2 rounded-full ${
                index === currentQuestion
                  ? 'bg-red-500'
                  : isCorrect
                  ? 'bg-green-500'
                  : 'bg-gray-300'
              }`}
            />
          ))}
          {Array(questions.length - answers.length)
            .fill(null)
            .map((_, index) => (
              <div
                key={`empty-${index}`}
                className="w-2 h-2 rounded-full bg-gray-200"
              />
            ))}
        </div>
      </div>

      <p className="text-lg mb-6">{question.text}</p>

      <div className="space-y-3">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleAnswerSelect(index)}
            disabled={selectedAnswer !== null}
            className={`w-full p-4 rounded-lg border text-left transition-colors ${
              selectedAnswer === null
                ? 'hover:bg-gray-50 border-gray-200'
                : selectedAnswer === index
                ? index === question.correctAnswer
                  ? 'bg-green-50 border-green-500'
                  : 'bg-red-50 border-red-500'
                : index === question.correctAnswer
                ? 'bg-green-50 border-green-500'
                : 'border-gray-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span>{option}</span>
              {selectedAnswer !== null && index === question.correctAnswer && (
                <CheckCircle className="w-5 h-5 text-green-500" />
              )}
              {selectedAnswer === index && index !== question.correctAnswer && (
                <XCircle className="w-5 h-5 text-red-500" />
              )}
            </div>
          </button>
        ))}
      </div>

      {showExplanation && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <p className="text-gray-600">{question.explanation}</p>
        </div>
      )}

      {selectedAnswer !== null && (
        <button
          onClick={handleNext}
          className="mt-6 flex items-center justify-center gap-2 bg-secondary-500 text-white px-6 py-3 rounded-lg hover:bg-secondary-600 transition-colors w-full"
        >
          {currentQuestion < questions.length - 1 ? (
            <>
              Next Question
              <ArrowRight className="w-5 h-5" />
            </>
          ) : (
            'Complete Quiz'
          )}
        </button>
      )}
    </div>
  );
};

export default QuizPlayer;