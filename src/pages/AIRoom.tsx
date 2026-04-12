import React from 'react';
import AIRoomComponent from '../components/AIRoomComponent';
import { motion } from 'motion/react';
import { Sparkles, BrainCircuit, GraduationCap } from 'lucide-react';

const AIRoom = () => {
  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header Section */}
        <div className="text-center space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 bg-orange-100 px-6 py-2 rounded-full border border-orange-200"
          >
            <Sparkles className="h-5 w-5 text-orange-600 animate-pulse" />
            <span className="text-sm font-black text-orange-600 uppercase tracking-widest">Next-Gen Learning</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter leading-none"
          >
            AI Study <span className="text-orange-600">Room</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-slate-500 font-bold max-w-2xl mx-auto leading-relaxed"
          >
            Your 24/7 personal tutor for Math, Physics, and ICT. Ask questions, solve problems, and master your HSC & Admission prep with AI.
          </motion.p>
        </div>

        {/* Main AI Room Container */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="h-[700px] w-full"
        >
          <AIRoomComponent title="Public AI Study Room" />
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-12">
          {[
            { 
              icon: BrainCircuit, 
              title: "Concept Mastery", 
              desc: "Deep dive into complex topics with simplified explanations tailored for your level." 
            },
            { 
              icon: GraduationCap, 
              title: "Exam Prep", 
              desc: "Get tips, strategies, and practice questions specifically for HSC and Admission exams." 
            },
            { 
              icon: Sparkles, 
              title: "Instant Solutions", 
              desc: "Stuck on a problem? Get step-by-step guidance and logical breakdowns instantly." 
            }
          ].map((feature, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + (i * 0.1) }}
              className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 hover:shadow-2xl transition-all group"
            >
              <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600 mb-6 group-hover:scale-110 transition-transform">
                <feature.icon className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-3 tracking-tight">{feature.title}</h3>
              <p className="text-slate-500 font-medium leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AIRoom;
