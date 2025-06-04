import React, { useState, useEffect } from 'react';
import { LogIn, UserPlus, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import users from '../../data/users.json';

interface LoginFormProps {
  onLogin: (user: any) => void;
}

const LoginForm = ({ onLogin }: LoginFormProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const backgroundImages = [
    'https://images.unsplash.com/photo-1555597673-b21d5c935865?auto=format&fit=crop&w=2000&h=1000',
    'https://images.unsplash.com/photo-1516054575922-f0b8eeadec1a?auto=format&fit=crop&w=2000&h=1000',
    'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=2000&h=1000',
    'https://images.unsplash.com/photo-1470509037663-253afd7f0f51?auto=format&fit=crop&w=2000&h=1000'
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % backgroundImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      const user = users.users.find(u => u.email === email && u.password === password);
      if (user) {
        onLogin(user);
      } else {
        setError('Invalid email or password');
      }
    } else {
      const newUser = {
        id: `student-${Date.now()}`,
        email,
        password,
        name,
        role: 'student',
        isAdmin: false,
        currentCourse: null,
        completedCourses: [],
        progress: 0
      };
      onLogin(newUser);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden">
      {/* Background image carousel */}
      <div className="absolute inset-0 transition-opacity duration-1000">
        {backgroundImages.map((img, index) => (
          <div
            key={img}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              currentImageIndex === index ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 bg-black/50" />
            <img
              src={img}
              alt="Background"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>

      <div className="relative w-full max-w-md mx-4">
        <Link
          to="/"
          className="absolute top-0 -translate-y-16 text-white hover:text-secondary-200 transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </Link>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Jing Wu Foundation Online
          </h1>
          <div className="space-y-2">
            <p className="font-chinese text-white/90">功夫之道</p>
            <p className="text-lg text-white/80">Path of Kung Fu</p>
            <p className="text-lg text-white/80">Martial Arts & Mandarin Learning</p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 shadow-2xl">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50/90 text-red-500 p-3 rounded-lg text-sm text-center">
                {error}
              </div>
            )}
            
            {!isLogin && (
              <div>
                <label htmlFor="name" className="sr-only">
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90"
                  placeholder="Full Name"
                />
              </div>
            )}
            
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90"
                placeholder="Email address"
              />
            </div>
            
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90"
                placeholder="Password"
              />
            </div>

            {isLogin && (
              <div className="text-sm text-center text-white/80">
                <p className="mb-2">Test Credentials:</p>
                <p>Admin: admin@kungfu.academy / admin123</p>
                <p>Student: student@kungfu.academy / student123</p>
              </div>
            )}

            <div className="space-y-4">
              <button
                type="submit"
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-secondary-500 hover:bg-secondary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary-500"
              >
                <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                  {isLogin ? (
                    <LogIn className="h-5 w-5 text-secondary-300 group-hover:text-secondary-200" />
                  ) : (
                    <UserPlus className="h-5 w-5 text-secondary-300 group-hover:text-secondary-200" />
                  )}
                </span>
                {isLogin ? 'Sign in' : 'Create Account'}
              </button>

              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="w-full text-center text-sm text-white hover:text-secondary-200"
              >
                {isLogin ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;