{/* Previous imports remain the same */}
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scroll, BookOpen, Users, Brain, ArrowRight, GraduationCap, Target, Layers, CheckCircle } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';

{/* Rest of the code remains the same until the navigation section */}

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

{/* Rest of the code remains the same until the About section */}

      {/* About Section */}
      <div id="about" className="relative bg-black/80 backdrop-blur-sm py-24">

{/* Rest of the code remains the same until the footer */}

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

{/* Rest of the code remains exactly the same */}

export default React