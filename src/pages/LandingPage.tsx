import React from 'react';
import { Link } from 'react-router-dom';
import { Scroll, BookOpen, Users, Brain, ArrowRight, GraduationCap } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      {/* Navigation */}
      <nav className="bg-white/90 backdrop-blur-sm sticky top-0 z-50 border-b border-primary-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2">
                <GraduationCap className="w-8 h-8 text-secondary-500" />
                <span className="text-xl font-bold text-primary-800">Jing Wu Foundation</span>
              </Link>
            </div>
            <div className="flex items-center gap-6">
              <Link to="/" className="text-primary-600 hover:text-primary-800">Home</Link>
              <Link to="/about" className="text-primary-600 hover:text-primary-800">About</Link>
              <Link to="/research" className="text-primary-600 hover:text-primary-800">Research</Link>
              <Link to="/app" className="text-primary-600 hover:text-primary-800">E-Learning</Link>
              <Link 
                to="/app" 
                className="bg-secondary-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors"
              >
                Start Learning
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-primary-900 mb-6">
              Advancing the Scientific Understanding of
              <span className="block text-secondary-500 mt-2">Chinese Internal Martial Arts</span>
            </h1>
            <p className="text-xl text-primary-600 mb-8 max-w-3xl mx-auto">
              The Jing Wu Foundation is a nonprofit organization dedicated to preserving and advancing traditional Chinese culture through rigorous research into Chinese Internal Martial Arts.
            </p>
            <div className="flex justify-center gap-4">
              <Link
                to="/app"
                className="bg-secondary-500 text-white px-6 py-3 rounded-lg hover:bg-secondary-600 transition-colors flex items-center gap-2"
              >
                Start Learning
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/research"
                className="bg-primary-100 text-primary-800 px-6 py-3 rounded-lg hover:bg-primary-200 transition-colors"
              >
                View Research
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Research Approach Section */}
      <div className="bg-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-primary-900 text-center mb-16">
            Our Research Approach
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="bg-primary-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Scroll className="w-8 h-8 text-secondary-500" />
              </div>
              <h3 className="text-xl font-semibold text-primary-800 mb-4">
                Linguistic Analysis & Classical Context
              </h3>
              <p className="text-primary-600">
                We examine historical texts and classical terminology to understand the authentic foundations of internal martial arts practices, placing ancient wisdom within its proper cultural and philosophical context.
              </p>
            </div>
            <div className="text-center">
              <div className="bg-primary-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="w-8 h-8 text-secondary-500" />
              </div>
              <h3 className="text-xl font-semibold text-primary-800 mb-4">
                Lineage Documentation & Oral Transmission
              </h3>
              <p className="text-primary-600">
                Through comprehensive interviews and study of established lineages, we document the clear transmission of neigong (internal energy cultivation) from masters who demonstrate practical mastery of internal energy principles.
              </p>
            </div>
            <div className="text-center">
              <div className="bg-primary-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <Brain className="w-8 h-8 text-secondary-500" />
              </div>
              <h3 className="text-xl font-semibold text-primary-800 mb-4">
                Objective Measurement & Translation
              </h3>
              <p className="text-primary-600">
                We work to demystify neigong by developing measurable, reproducible methods that translate traditional practices into accessible, objective frameworks for modern practitioners.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Vision Section */}
      <div className="bg-primary-900 text-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6">Our Vision</h2>
            <p className="text-xl text-primary-100 mb-8">
              To bridge the gap between ancient wisdom and contemporary understanding, making the profound benefits of Chinese Internal Martial Arts accessible through evidence-based research and clear transmission of authentic practices.
            </p>
            <p className="text-lg font-chinese text-secondary-300">
              功夫之道 - The Way of Kung Fu
            </p>
          </div>
        </div>
      </div>

      {/* E-Learning Section */}
      <div className="bg-gradient-to-b from-white to-primary-50 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-primary-900 mb-4">
              Start Your Learning Journey
            </h2>
            <p className="text-xl text-primary-600">
              Access our comprehensive e-learning platform and begin your journey into Chinese Internal Martial Arts.
            </p>
          </div>
          <div className="flex justify-center">
            <Link
              to="/app"
              className="bg-secondary-500 text-white px-8 py-4 rounded-lg hover:bg-secondary-600 transition-colors flex items-center gap-2 text-lg"
            >
              <BookOpen className="w-6 h-6" />
              Access E-Learning Platform
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-primary-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap className="w-8 h-8 text-secondary-500" />
                <span className="text-xl font-bold">Jing Wu Foundation</span>
              </div>
              <p className="text-primary-200">
                Preserving tradition through scholarship, advancing understanding through science.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li><Link to="/" className="text-primary-200 hover:text-white">Home</Link></li>
                <li><Link to="/about" className="text-primary-200 hover:text-white">About</Link></li>
                <li><Link to="/research" className="text-primary-200 hover:text-white">Research</Link></li>
                <li><Link to="/app" className="text-primary-200 hover:text-white">E-Learning</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Resources</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-primary-200 hover:text-white">Publications</a></li>
                <li><a href="#" className="text-primary-200 hover:text-white">Research Papers</a></li>
                <li><a href="#" className="text-primary-200 hover:text-white">Documentation</a></li>
                <li><a href="#" className="text-primary-200 hover:text-white">Support</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Contact</h3>
              <ul className="space-y-2">
                <li className="text-primary-200">Email: info@jingwu.org</li>
                <li className="text-primary-200">Phone: (555) 123-4567</li>
                <li className="text-primary-200">Location: San Francisco, CA</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-primary-800 mt-12 pt-8 text-center text-primary-200">
            <p>&copy; {new Date().getFullYear()} Jing Wu Foundation. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;