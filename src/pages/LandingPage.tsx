{/* Leadership Team */}
<motion.div
  initial="hidden"
  whileInView="visible"
  viewport={{ once: true, amount: 0.3 }}
  variants={staggerContainer}
  className="mb-16"
>
  <motion.h3 
    className="text-2xl font-bold text-white text-center mb-8"
    variants={fadeInUp}
  >
    Our Leadership Team
  </motion.h3>
  <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl mx-auto">
    {[
      {
        name: "Raphael Smith",
        title: "Director & Head Instructor",
        backgroundImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&h=400",
        credentials: [
          "MA, Fuller Theological Seminary",
          "BA, Andrews University",
          "5th Generation Song Family Boxing Lineage Holder",
          "5th Duan, China's Wushu Association",
          "Certified Coach, Beijing Xingyiquan Research Association"
        ]
      },
      {
        name: "Chang Linglin",
        title: "Chief Financial Officer & Chinese Culture Director",
        backgroundImage: "https://images.unsplash.com/photo-1494790108755-2616b612b786?auto=format&fit=crop&w=400&h=400",
        credentials: [
          "BA, University of Colorado Denver",
          "BA, China Agricultural University",
          "Experienced Translator",
          "Artist in Chinese Brush Painting and Calligraphy"
        ]
      }
    ].map((person, index) => (
      <motion.div 
        key={index}
        className="relative group h-64 cursor-pointer"
        variants={cardVariants}
      >
        {/* Circle State - Default */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center group-hover:opacity-0"
          initial={{ opacity: 1 }}
          whileHover={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className="w-64 h-64 rounded-full overflow-hidden relative"
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(${person.backgroundImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.3 }}
          >
            {/* Name overlay on circle */}
            <div className="absolute inset-0 flex items-end justify-center pb-8">
              <h4 className="text-xl font-bold text-white text-center px-4">
                {person.name}
              </h4>
            </div>
          </motion.div>
        </motion.div>

        {/* Card State - On Hover */}
        <motion.div
          className="absolute inset-0 bg-black/90 backdrop-blur-sm rounded-lg p-6 opacity-0 group-hover:opacity-100 overflow-y-auto"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.9), rgba(0,0,0,0.95)), url(${person.backgroundImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
          initial={{ 
            opacity: 0, 
            scale: 0.8, 
            borderRadius: "50%",
            width: "256px",
            height: "256px",
            left: "50%",
            top: "50%",
            x: "-50%",
            y: "-50%"
          }}
          whileHover={{ 
            opacity: 1, 
            scale: 1,
            borderRadius: "8px",
            width: "100%",
            height: "100%",
            left: "0%",
            top: "0%",
            x: "0%",
            y: "0%"
          }}
          transition={{ 
            duration: 0.5, 
            ease: "easeOut",
            borderRadius: { duration: 0.3 }
          }}
        >
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-200">
            <h4 className="text-xl font-bold text-white mb-2">
              {person.name}
            </h4>
            <p className="text-secondary-500 mb-4">
              {person.title}
            </p>
            <ul className="text-white/80 space-y-2">
              {person.credentials.map((credential, credIndex) => (
                <li 
                  key={credIndex}
                  className="text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ 
                    transitionDelay: `${300 + (credIndex * 50)}ms` 
                  }}
                >
                  {credential}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </motion.div>
    ))}
  </div>
</motion.div>