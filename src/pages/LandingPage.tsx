import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scroll, BookOpen, Users, Brain, ArrowRight, GraduationCap, Target, Layers, CheckCircle } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';

const backgrounds = [
  'https://images.unsplash.com/photo-1470468969717-61d5d54fd036?auto=format&fit=crop&w=2000&h=1200',
  'https://images.unsplash.com/photo-1516054575922-f0b8eeadec1a?auto=format&fit=crop&w=2000&h=1200',
  'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=2000&h=1200',
  'https://images.unsplash.com/photo-1470509037663-253afd7f0f51?auto=format&fit=crop&w=2000&h=1200'
];

const LandingPage = () => {
  const { scrollYProgress } = useScroll();
  const [currentBg, setCurrentBg] = useState(0);

  useEffect(() => {
    const unsubscribe = scrollYProgress.onChange(latest => {
      const index = Math.min(
        Math.floor(latest * backgrounds.length),
        backgrounds.length - 1
      );
      setCurrentBg(index);
    });

    return () => unsubscribe();
  }, [scrollYProgress]);

  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, -100]);

  return (
    <div className="min-h-screen">
      {/* Fixed background images */}
      <div className="fixed inset-0 -z-10">
        {backgrounds.map((bg, index) => (
          <div
            key={bg}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{
              opacity: currentBg === index ? 1 : 0,
              backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.5), rgba(0,0,0,0.7)), url(${bg})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        ))}
      </div>

      {/* Navigation */}
      <nav className="bg-black/20 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2">
                <GraduationCap className="w-8 h-8 text-secondary-500" />
                <span className="text-xl font-bold text-white">Jing Wu Foundation</span>
              </Link>
            </div>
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

      {/* Hero Section */}
      <motion.div 
        className="relative min-h-screen flex items-center"
        style={{ opacity, y }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <motion.div 
            className="text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl font-bold text-white mb-6">
              Advancing the Scientific Understanding of
              <span className="block text-secondary-500 mt-2">Chinese Internal Martial Arts</span>
            </h1>
            <p className="text-xl text-white/90 mb-8 max-w-3xl mx-auto">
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
                to="/workshops"
                className="bg-white/10 backdrop-blur-sm text-white px-6 py-3 rounded-lg hover:bg-white/20 transition-colors"
              >
                Book Workshop
              </Link>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* About Section */}
      <div id="about" className="relative bg-black py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl font-bold text-white mb-4">About the Jing Wu Foundation</h2>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
              Reclaiming Human Potential through authentic practice and rigorous research
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="prose prose-lg prose-invert mx-auto mb-16"
          >
            <p className="text-white/80">
              The Jing Wu Foundation exists to demonstrate the remarkable human capacity to achieve extraordinary physical, mental, and spiritual feats—abilities that skeptics often dismiss as fake, phony, or fraudulent when associated with Chinese Internal Martial Arts. These skills, once celebrated despite their rarity, represent genuine human potential that shouldn't be diminished by others' inability to achieve them.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h3 className="text-2xl font-bold text-white mb-4">Our Origin Story</h3>
              <p className="text-white/80">
                While officially founded in 2023, our journey began in 2014 when Director Raphael Smith witnessed extraordinary internal power from a little-known master. This encounter sparked a fundamental question that would shape our mission: "How does this practice (neigong) look for a beginner?"
              </p>
              <p className="text-white/80 mt-4">
                After fifteen years of researching and studying with masters throughout Asia, Raphael recognized that access to these transformative arts was often hindered by unnecessary obstacles—master worship, doctrinal rigidity, and other barriers that prevented students from developing practical skills.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h3 className="text-2xl font-bold text-white mb-4">The Jing Wu Method</h3>
              <div className="space-y-4">
                {[
                  {
                    icon: <Target className="w-6 h-6 text-secondary-500" />,
                    title: "Questioning",
                    description: "Critical inquiry drives understanding"
                  },
                  {
                    icon: <Layers className="w-6 h-6 text-secondary-500" />,
                    title: "Scaffolding",
                    description: "Building skills systematically and accessibly"
                  },
                  {
                    icon: <CheckCircle className="w-6 h-6 text-secondary-500" />,
                    title: "Standardizing",
                    description: "Creating reproducible, measurable outcomes"
                  }
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="mt-1">{item.icon}</div>
                    <div>
                      <h4 className="text-lg font-semibold text-white">{item.title}</h4>
                      <p className="text-white/80">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Leadership Team */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <h3 className="text-2xl font-bold text-white text-center mb-8">Our Leadership Team</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6">
                <h4 className="text-xl font-bold text-white mb-2">Raphael Smith</h4>
                <p className="text-secondary-500 mb-4">Director & Head Instructor</p>
                <ul className="text-white/80 space-y-2">
                  <li>MA, Fuller Theological Seminary</li>
                  <li>BA, Andrews University</li>
                  <li>5th Generation Song Family Boxing Lineage Holder</li>
                  <li>5th Duan, China's Wushu Association</li>
                  <li>Certified Coach, Beijing Xingyiquan Research Association</li>
                </ul>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6">
                <h4 className="text-xl font-bold text-white mb-2">Chang Linglin</h4>
                <p className="text-secondary-500 mb-4">Chief Financial Officer & Chinese Culture Director</p>
                <ul className="text-white/80 space-y-2">
                  <li>BA, University of Colorado Denver</li>
                  <li>BA, China Agricultural University</li>
                  <li>Experienced Translator</li>
                  <li>Artist in Chinese Brush Painting and Calligraphy</li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Research Approach Section */}
      <div className="relative bg-black/80 backdrop-blur-sm py-24 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2 
            className="text-3xl font-bold text-white text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            Our Research Approach
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              {
                icon: <Scroll className="w-8 h-8 text-secondary-500" />,
                title: "Linguistic Analysis & Classical Context",
                description: "We examine historical texts and classical terminology to understand the authentic foundations of internal martial arts practices."
              },
              {
                icon: <Users className="w-8 h-8 text-secondary-500" />,
                title: "Lineage Documentation & Oral Transmission",
                description: "Through comprehensive interviews and study of established lineages, we document the clear transmission of neigong."
              },
              {
                icon: <Brain className="w-8 h-8 text-secondary-500" />,
                title: "Objective Measurement & Translation",
                description: "We work to demystify neigong by developing measurable, reproducible methods for modern practitioners."
              }
            ].map((item, index) => (
              <motion.div 
                key={index}
                className="text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
              >
                <div className="bg-white/10 backdrop-blur-sm w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  {item.icon}
                </div>
                <h3 className="text-xl font-semibold text-white mb-4">
                  {item.title}
                </h3>
                <p className="text-white/80">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Vision & Learning Section */}
      <div className="relative bg-black/80 backdrop-blur-sm text-white py-24 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            {/* Vision */}
            <motion.div 
              className="text-left"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl font-bold mb-6">Our Vision</h2>
              <p className="text-xl text-white/80 mb-8">
                To bridge the gap between ancient wisdom and contemporary understanding, making the profound benefits of Chinese Internal Martial Arts accessible through evidence-based research and clear transmission of authentic practices.
              </p>
              <p className="text-2xl font-chinese text-secondary-400">
                功夫之道 - The Way of Kung Fu
              </p>
            </motion.div>

            {/* Start Learning */}
            <motion.div 
              className="text-left"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl font-bold mb-6">Start Your Journey</h2>
              <p className="text-xl text-white/80 mb-8">
                Access our comprehensive e-learning platform and begin your journey into Chinese Internal Martial Arts with expert guidance and structured curriculum.
              </p>
              <Link
                to="/app"
                className="bg-secondary-500 text-white px-8 py-4 rounded-lg hover:bg-secondary-600 transition-colors inline-flex items-center gap-2 text-lg"
              >
                <BookOpen className="w-6 h-6" />
                Access E-Learning Platform
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative bg-black/90 backdrop-blur-sm text-white py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap className="w-8 h-8 text-secondary-500" />
                <span className="text-xl font-bold">Jing Wu Foundation</span>
              </div>
              <p className="text-white/80">
                Preserving tradition through scholarship, advancing understanding through science.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Quick Links</h3>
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
            <div>
              <h3 className="font-semibold mb-4">Resources</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-white/60 hover:text-white">Publications</a></li>
                <li><a href="#" className="text-white/60 hover:text-white">Documentation</a></li>
                <li><a href="#" className="text-white/60 hover:text-white">Support</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Contact</h3>
              <ul className="space-y-2">
                <li className="text-white/60">Email: info@jingwu.org</li>
                <li className="text-white/60">Phone: (555) 123-4567</li>
                <li className="text-white/60">Location: San Francisco, CA</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 mt-12 pt-8 text-center text-white/60">
            <p>&copy; {new Date().getFullYear()} Jing Wu Foundation. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;