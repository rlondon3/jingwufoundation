import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scroll, BookOpen, Users, Brain, ArrowRight, GraduationCap, Target, Layers, CheckCircle } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';

function LandingPage() {
  return (
    <div className="min-h-screen bg-primary-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Link to="/" className="text-white/80 hover:text-white">Home</Link>
              <a 
                href="#about" 
                className="text-white/80 hover:text-white cursor-pointer"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                About
              </a>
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

      {/* About Section */}
      <div id="about" className="relative bg-black/80 backdrop-blur-sm py-24">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-1">
              <h2 className="text-2xl font-bold text-white mb-4">Quick Links</h2>
              <ul className="space-y-2">
                <li><Link to="/" className="text-white/60 hover:text-white">Home</Link></li>
                <li>
                  <a 
                    href="#about" 
                    className="text-white/60 hover:text-white cursor-pointer"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    About
                  </a>
                </li>
                <li><Link to="/workshops" className="text-white/60 hover:text-white">Workshops</Link></li>
                <li><Link to="/app" className="text-white/60 hover:text-white">E-Learning</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;