import React from 'react';
import { motion } from 'motion/react';
import { Plus, Minus, X, Divide, Hash, Percent, Calculator, BookOpen, GraduationCap, Variable, FunctionSquare, Binary } from 'lucide-react';

const FloatingElements = () => {
  const elements = [
    { Icon: Plus, size: 24, top: '15%', left: '5%', duration: 25, delay: 0 },
    { Icon: Minus, size: 20, top: '25%', right: '8%', duration: 22, delay: 2 },
    { Icon: X, size: 20, top: '5%', left: '40%', duration: 32, delay: 3.5 },
    { Icon: Divide, size: 24, bottom: '15%', left: '10%', duration: 28, delay: 1 },
    { Icon: Hash, size: 18, bottom: '20%', right: '15%', duration: 35, delay: 5 },
    { Icon: Variable, size: 22, top: '40%', left: '80%', duration: 30, delay: 4 },
    { Icon: FunctionSquare, size: 24, bottom: '40%', left: '5%', duration: 27, delay: 2.5 },
    { Icon: Binary, size: 20, top: '60%', right: '40%', duration: 33, delay: 6 },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {elements.map((el, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 0.05, 0.05, 0],
            y: [-10, 10, -10],
            rotate: [0, 360],
          }}
          transition={{
            duration: el.duration,
            repeat: Infinity,
            delay: el.delay,
            ease: "easeInOut"
          }}
          style={{
            position: 'absolute',
            top: el.top,
            left: (el as any).left,
            right: (el as any).right,
            bottom: (el as any).bottom,
            color: '#ea580c', // orange-600
          }}
        >
          <el.Icon size={el.size} strokeWidth={1.5} />
        </motion.div>
      ))}
    </div>
  );
};

export default FloatingElements;
