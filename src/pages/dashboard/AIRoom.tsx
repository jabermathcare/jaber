import React from 'react';
import AIRoomComponent from '../../components/AIRoomComponent';
import { motion } from 'motion/react';
import { Sparkles, Bot } from 'lucide-react';

const AIRoomDashboard = () => {
  return (
    <div className="space-y-8 h-[calc(100vh-12rem)] flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 flex-shrink-0">
        <div className="relative">
          <h2 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
            <Bot className="h-10 w-10 text-orange-600" />
            AI Study <span className="text-orange-600">Room</span>
          </h2>
          <div className="absolute -bottom-2 left-0 w-24 h-1 bg-gradient-to-r from-orange-600 to-orange-400 rounded-full"></div>
        </div>
        
        <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-slate-200 shadow-sm">
          <Sparkles className="h-5 w-5 text-orange-600" />
          <span className="text-sm font-black text-slate-600 uppercase tracking-widest">Student Assistant Active</span>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <AIRoomComponent title="Student AI Assistant" />
      </div>
    </div>
  );
};

export default AIRoomDashboard;
