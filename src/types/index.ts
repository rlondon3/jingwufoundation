export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'instructor' | 'admin';
  avatar?: string;
  belt: string;
  progress: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  instructor: string;
  duration: string;
  totalLessons: number;
  completedLessons: number;
  modules: Module[];
  skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'all';
  prerequisites: string[];
  learningObjectives: string[];
  estimatedHours: number;
  category: string;
  language: string;
  lastUpdated: string;
  rating: number;
  enrolledStudents: number;
  pricing: {
    regular: number;
    discounted: number;
    currency: string;
    installments: {
      available: boolean;
      months: number;
      monthlyAmount: number;
    };
    features: string[];
  };
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  type: 'video' | 'article' | 'quiz';
  duration: string;
  completed: boolean;
  content: {
    videoUrl?: string;
    description?: string;
    text?: string;
    questions?: Question[];
  };
}