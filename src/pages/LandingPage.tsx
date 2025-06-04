{/* Previous code remains the same until the Leadership Team section */}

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

{/* Rest of the code remains the same */}