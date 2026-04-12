import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import LoadingSpinner from './LoadingSpinner';

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [isNavigating, setIsNavigating] = useState(true);

  useEffect(() => {
    setIsNavigating(true);
    window.scrollTo(0, 0);

    const timer = setTimeout(() => {
      setIsNavigating(false);
    }, 1000); // Increased to 1000ms to make it clearly visible

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <>
      <AnimatePresence>
        {isNavigating && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="min-h-screen bg-white flex items-center justify-center fixed inset-0 z-[9999]"
          >
            <LoadingSpinner />
          </motion.div>
        )}
      </AnimatePresence>
      <div style={{ visibility: isNavigating ? 'hidden' : 'visible', height: isNavigating ? 0 : 'auto', overflow: isNavigating ? 'hidden' : 'visible' }}>
        {children}
      </div>
    </>
  );
}
