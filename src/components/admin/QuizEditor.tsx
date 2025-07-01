import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Lesson, Question } from '../../types';

interface QuizEditorProps {
  content: Lesson['content'];
  onChange: (content: Lesson['content']) => void;
}

const QuizEditor = ({ content, onChange }: QuizEditorProps) => {
  const [questions, setQuestions] = useState(content.questions || []);

  const addQuestion = () => {
    const newQuestion: Question = {
      id: `q${Date.now()}`,
      text: '',
      options: ['', ''],
      correctAnswer: 0,
      explanation: ''
    };
    const updatedQuestions = [...questions, newQuestion];
    setQuestions(updatedQuestions);
    onChange({ ...content, questions: updatedQuestions });
  };

  const updateQuestion = (index: number, updates: Partial<Question>) => {
    const updatedQuestions = questions.map((q, i) => 
      i === index ? { ...q, ...updates } : q
    );
    setQuestions(updatedQuestions);
    onChange({ ...content, questions: updatedQuestions });
  };

  const removeQuestion = (index: number) => {
    const updatedQuestions = questions.filter((_, i) => i !== index);
    setQuestions(updatedQuestions);
    onChange({ ...content, questions: updatedQuestions });
  };

  const addOption = (questionIndex: number) => {
    const updatedQuestions = questions.map((q, i) => {
      if (i === questionIndex) {
        return {
          ...q,
          options: [...q.options, '']
        };
      }
      return q;
    });
    setQuestions(updatedQuestions);
    onChange({ ...content, questions: updatedQuestions });
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const updatedQuestions = questions.map((q, i) => {
      if (i === questionIndex) {
        const newOptions = [...q.options];
        newOptions[optionIndex] = value;
        return {
          ...q,
          options: newOptions
        };
      }
      return q;
    });
    setQuestions(updatedQuestions);
    onChange({ ...content, questions: updatedQuestions });
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    const updatedQuestions = questions.map((q, i) => {
      if (i === questionIndex) {
        const newOptions = q.options.filter((_, oi) => oi !== optionIndex);
        return {
          ...q,
          options: newOptions,
          correctAnswer: q.correctAnswer >= optionIndex ? 
            (q.correctAnswer > 0 ? q.correctAnswer - 1 : 0) : 
            q.correctAnswer
        };
      }
      return q;
    });
    setQuestions(updatedQuestions);
    onChange({ ...content, questions: updatedQuestions });
  };

  return (
    <div className="space-y-6">
      {questions.map((question, questionIndex) => (
        <div key={question.id} className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Question {questionIndex + 1}</h3>
            <button
              onClick={() => removeQuestion(questionIndex)}
              className="text-gray-400 hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Question Text
              </label>
              <input
                type="text"
                value={question.text}
                onChange={(e) => {
                  // Update local state immediately for real-time typing
                  const updatedQuestions = questions.map((q, i) => 
                    i === questionIndex ? { ...q, text: e.target.value } : q
                  );
                  setQuestions(updatedQuestions);
                }}
                onBlur={(e) => {
                  // Update parent state only when field loses focus
                  console.log('QuizEditor question text onBlur:', e.target.value);
                  onChange({ ...content, questions });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Enter your question"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Answer Options
              </label>
              <div className="space-y-2">
                {question.options.map((option, optionIndex) => (
                  <div key={optionIndex} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={question.correctAnswer === optionIndex}
                      onChange={() => updateQuestion(questionIndex, { correctAnswer: optionIndex })}
                      className="w-4 h-4 text-red-500 rounded focus:ring-red-500"
                    />
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => {
                        // Update local state immediately for real-time typing
                        const updatedQuestions = questions.map((q, i) => {
                          if (i === questionIndex) {
                            const newOptions = [...q.options];
                            newOptions[optionIndex] = e.target.value;
                            return { ...q, options: newOptions };
                          }
                          return q;
                        });
                        setQuestions(updatedQuestions);
                      }}
                      onBlur={(e) => {
                        // Update parent state only when field loses focus
                        console.log('QuizEditor option onBlur:', e.target.value);
                        onChange({ ...content, questions });
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder={`Option ${optionIndex + 1}`}
                    />
                    {question.options.length > 2 && (
                      <button
                        onClick={() => removeOption(questionIndex, optionIndex)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              
              <button
                onClick={() => addOption(questionIndex)}
                className="mt-2 flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
              >
                <Plus className="w-4 h-4" />
                Add Option
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Explanation
              </label>
              <textarea
                value={question.explanation}
                onChange={(e) => {
                  // Update local state immediately for real-time typing
                  const updatedQuestions = questions.map((q, i) => 
                    i === questionIndex ? { ...q, explanation: e.target.value } : q
                  );
                  setQuestions(updatedQuestions);
                }}
                onBlur={(e) => {
                  // Update parent state only when field loses focus
                  console.log('QuizEditor explanation onBlur:', e.target.value);
                  onChange({ ...content, questions });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                rows={3}
                placeholder="Explain why this answer is correct"
              />
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={addQuestion}
        className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Add Question
      </button>
    </div>
  );
};

export default QuizEditor;