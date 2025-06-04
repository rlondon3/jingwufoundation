import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Book, Users, Star } from 'lucide-react';

const LandingPage = () => {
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

  return (
    <div className="min-h-screen bg-primary-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-primary-900/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-white text-xl font-bold">
                Jing Wu Foundation
              </Link>
            </div>
            <div className="flex items-center gap-6">
              <Link to="/" className="text-white/80 hover:text-white transition-colors">
                Home
              </Link>
              <Link to="/about" className="text-white/80 hover:text-white transition-colors">
                About
              </Link>
              <Link to="/app" className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors">
                Start Learning
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center">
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

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <h1 className="text-5xl font-bold text-white mb-6">
              Discover the Power of Traditional Chinese Martial Arts
            </h1>
            <p className="text-xl text-white/90 mb-8">
              Join our community and embark on a transformative journey through authentic kung fu training and cultural immersion.
            </p>
            <div className="flex items-center gap-4">
              <Link
                to="/app"
                className="px-6 py-3 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors inline-flex items-center gap-2"
              >
                Start Your Journey
                <ChevronRight className="w-5 h-5" />
              </Link>
              <Link
                to="/workshops"
                className="px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
              >
                Book Workshop
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Vision and Start Learning Section */}
      <section className="py-24 bg-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h2 className="text-3xl font-bold text-primary-900">Our Vision</h2>
              <p className="text-lg text-primary-700">
                The Jing Wu Foundation exists to demonstrate the remarkable human capacity to achieve extraordinary physical, mental, and spiritual feats—abilities that skeptics often dismiss as fake, phony, or fraudulent when associated with Chinese Internal Martial Arts.
              </p>
              <p className="text-lg text-primary-700">
                We're committed to proving their authenticity through rigorous research and practical demonstration.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl p-8 shadow-xl"
            >
              <h2 className="text-2xl font-bold text-primary-900 mb-6">
                Start Your Learning Journey
              </h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary-100 rounded-lg">
                    <Book className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary-900">
                      Comprehensive Curriculum
                    </h3>
                    <p className="text-primary-600">
                      Access structured learning paths designed for all skill levels
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary-100 rounded-lg">
                    <Users className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary-900">
                      Expert Instruction
                    </h3>
                    <p className="text-primary-600">
                      Learn from experienced masters and certified instructors
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary-100 rounded-lg">
                    <Star className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary-900">
                      Achievement System
                    </h3>
                    <p className="text-primary-600">
                      Track your progress and earn recognition for your skills
                    </p>
                  </div>
                </div>
                <Link
                  to="/app"
                  className="block w-full text-center px-6 py-3 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors mt-8"
                >
                  Begin Your Training
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto text-center mb-16"
          >
            <h2 className="text-3xl font-bold text-primary-900 mb-4">
              About the Jing Wu Foundation
            </h2>
            <p className="text-xl text-primary-700">
              Reclaiming Human Potential
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h3 className="text-2xl font-bold text-primary-900">Our Origin Story</h3>
              <p className="text-lg text-primary-700">
                While officially founded in 2023, our journey began in 2014 when Director Raphael Smith witnessed extraordinary internal power from a little-known master. This encounter sparked a fundamental question that would shape our mission: "How does this practice (neigong) look for a beginner?"
              </p>
              <p className="text-lg text-primary-700">
                After fifteen years of researching and studying with masters throughout Asia, Raphael recognized that access to these transformative arts was often hindered by unnecessary obstacles—master worship, doctrinal rigidity, and other barriers that prevented students from developing practical skills.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h3 className="text-2xl font-bold text-primary-900">The Jing Wu Method</h3>
              <div className="space-y-4">
                <div className="bg-primary-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-primary-900 mb-2">Questioning</h4>
                  <p className="text-primary-700">Critical inquiry drives understanding</p>
                </div>
                <div className="bg-primary-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-primary-900 mb-2">Scaffolding</h4>
                  <p className="text-primary-700">Building skills systematically and accessibly</p>
                </div>
                <div className="bg-primary-50 p-6 rounded-lg">
                  <h4 className="font-semibold text-primary-900 mb-2">Standardizing</h4>
                  <p className="text-primary-700">Creating reproducible, measurable outcomes</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Leadership Team */}
      <section className="py-24 bg-primary-900 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1533157774524-499b6c77e431?auto=format&fit=crop&w=2000')] bg-cover bg-center opacity-10" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <h3 className="text-3xl font-bold text-white text-center mb-8">Our Leadership Team</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6">
                <div className="flex items-start gap-6">
                  <img 
                    src="https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=200&h=200" 
                    alt="Raphael Smith"
                    className="w-24 h-24 rounded-lg object-cover"
                  />
                  <div>
                    <h4 className="text-xl font-bold text-white mb-2">Raphael Smith</h4>
                    <p className="text-secondary-500 mb-4">Director & Head Instructor</p>
                    <ul className="text-white/80 space-y-2 text-sm">
                      <li>MA, Fuller Theological Seminary</li>
                      <li>BA, Andrews University</li>
                      <li>5th Generation Song Family Boxing Lineage Holder</li>
                      <li>5th Duan, China's Wushu Association</li>
                      <li>Certified Coach, Beijing Xingyiquan Research Association</li>
                    </ul>
                  </div>
                </div>
              </div>
              <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6">
                <div className="flex items-start gap-6">
                  <img 
                    src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&h=200" 
                    alt="Chang Linglin"
                    className="w-24 h-24 rounded-lg object-cover"
                  />
                  <div>
                    <h4 className="text-xl font-bold text-white mb-2">Chang Linglin</h4>
                    <p className="text-secondary-500 mb-4">Chief Financial Officer & Chinese Culture Director</p>
                    <ul className="text-white/80 space-y-2 text-sm">
                      <li>BA, University of Colorado Denver</li>
                      <li>BA, China Agricultural University</li>
                      <li>Experienced Translator</li>
                      <li>Artist in Chinese Brush Painting and Calligraphy</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Looking Forward Section */}
      <section className="py-24 bg-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto"
          >
            <h3 className="text-2xl font-bold text-primary-900 mb-6">Looking Forward</h3>
            <p className="text-lg text-primary-700 mb-8">
              Our current focus centers on advancing neigong as a practical means of internal energy work, with students achieving remarkable skills in unprecedented timeframes. Our future vision extends beyond our foundation: we aim to standardize the Jing Wu Method for adoption by any organization interested in authentic neigong practice.
            </p>
            <div className="bg-white rounded-lg p-8 shadow-lg">
              <h4 className="text-xl font-bold text-primary-900 mb-4">Join Our Mission</h4>
              <p className="text-primary-700 mb-6">
                We invite those who share our vision to support this vital research by providing resources that further our studies and create opportunities for others to experience these transformative practices. Together, we can restore these extraordinary human capabilities to their rightful place in our understanding of human potential.
              </p>
              <p className="text-lg font-semibold text-secondary-500">
                Proving the possible, one student at a time.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="text-lg font-bold mb-4">Jing Wu Foundation</h4>
              <p className="text-primary-300">
                Reclaiming human potential through authentic martial arts training.
              </p>
            </div>
            <div>
              <h4 className="text-lg font-bold mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/app" className="text-primary-300 hover:text-white transition-colors">
                    Start Learning
                  </Link>
                </li>
                <li>
                  <Link to="/workshops" className="text-primary-300 hover:text-white transition-colors">
                    Book Workshop
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="text-primary-300 hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-bold mb-4">Contact</h4>
              <ul className="space-y-2 text-primary-300">
                <li>Email: info@jingwupai.org</li>
                <li>Location: Denver, Colorado</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-primary-800 mt-8 pt-8 text-center text-primary-300">
            <p>&copy; {new Date().getFullYear()} Jing Wu Foundation. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;