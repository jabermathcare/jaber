import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Image as ImageIcon, X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { safeJson } from '../../utils/api';

const ClassSlides = () => {
  const { token } = useAuth();
  const [slides, setSlides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchSlides();
  }, [token]);

  const fetchSlides = async () => {
    if (!token) return;
    try {
      const [slidesRes, profileRes, enrollRes] = await Promise.all([
        fetch(`/api/class-slides?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/my-profile?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/my-enrollments?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (slidesRes.ok && profileRes.ok && enrollRes.ok) {
        const slidesData = await safeJson(slidesRes);
        const profileData = await safeJson(profileRes);
        const enrollData = await safeJson(enrollRes);
        
        const userData = profileData.user;
        const activeEnrollments = enrollData.filter((e: any) => e.status === 'contacted' || e.status === 'approved');
        const userEnrolledCourseIds = userData?.enrolled_courses?.map((c: any) => typeof c === 'string' ? c : c.id) || [];

        const filteredSlides = (Array.isArray(slidesData) ? slidesData : []).filter((slide: any) => {
          // 1. If it's for everyone
          if (!slide.course_id && !slide.program_id && (!slide.batch_id || slide.batch_id.toLowerCase() === 'all')) return true;

          // 2. If it's for a specific course
          if (slide.course_id && slide.course_id.toLowerCase() !== 'all') {
            const isEnrolledInCourse = (userData?.course_id && String(userData.course_id) === String(slide.course_id)) ||
                                       userEnrolledCourseIds.some((cid: any) => String(cid) === String(slide.course_id)) ||
                                       activeEnrollments.some((e: any) => String(e.course_id) === String(slide.course_id));
            return isEnrolledInCourse;
          }

          // 3. If it's for a specific program
          if (slide.program_id && slide.program_id.toLowerCase() !== 'all') {
            const isEnrolledInProgram = (userData?.program_id && String(userData.program_id) === String(slide.program_id)) ||
                                        activeEnrollments.some((e: any) => String(e.program_id) === String(slide.program_id));
            if (!isEnrolledInProgram) return false;
            
            // If program matches, check batch
            if (slide.batch_id && slide.batch_id.toLowerCase() !== 'all') {
              const isEnrolledInBatch = (userData?.batch_id && String(userData.batch_id) === String(slide.batch_id)) || 
                                        (userData?.batch_id_2 && String(userData.batch_id_2) === String(slide.batch_id)) ||
                                        activeEnrollments.some((e: any) => String(e.batch_id) === String(slide.batch_id));
              return isEnrolledInBatch;
            }
            return true; // Program matches and no specific batch required
          }

          return false;
        });

        setSlides(filteredSlides);
      }
    } catch (error) {
      console.error('Failed to fetch class slides:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-8 pb-20">
      <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
        <ImageIcon className="h-8 w-8 text-orange-600" />
        Class Slides
      </h1>

      {slides.length === 0 ? (
        <div className="text-center py-20 glass rounded-[3rem] border-dashed border-2 border-slate-200">
          <ImageIcon className="h-16 w-16 mx-auto text-slate-300 mb-4" />
          <p className="text-xl text-slate-500 font-bold">No slides available yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {slides.map((slide, index) => (
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.05 }}
              onClick={() => setSelectedSlideIndex(index)}
              className="aspect-video rounded-2xl overflow-hidden shadow-lg cursor-pointer border border-slate-200"
            >
              <img src={slide.image_url} alt={slide.caption || 'Slide'} className="w-full h-full object-cover" />
            </motion.div>
          ))}
        </div>
      )}

      {/* Slide Viewer Modal */}
      <AnimatePresence>
        {selectedSlideIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl"
            onClick={() => setSelectedSlideIndex(null)}
          >
            <button 
              onClick={() => setSelectedSlideIndex(null)}
              className="absolute top-6 right-6 text-white p-3 rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-8 w-8" />
            </button>
            
            <button 
              onClick={(e) => { e.stopPropagation(); setSelectedSlideIndex(prev => prev! > 0 ? prev! - 1 : slides.length - 1); }}
              className="absolute left-6 text-white p-3 rounded-full bg-white/10 hover:bg-white/20"
            >
              <ChevronLeft className="h-8 w-8" />
            </button>
            
            <button 
              onClick={(e) => { e.stopPropagation(); setSelectedSlideIndex(prev => prev! < slides.length - 1 ? prev! + 1 : 0); }}
              className="absolute right-6 text-white p-3 rounded-full bg-white/10 hover:bg-white/20"
            >
              <ChevronRight className="h-8 w-8" />
            </button>

            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <img 
                src={slides[selectedSlideIndex].image_url} 
                alt="Slide" 
                className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl"
              />
              <a 
                href={slides[selectedSlideIndex].image_url} 
                download 
                target="_blank" 
                rel="noopener noreferrer" 
                className="absolute bottom-4 right-4 p-3 bg-orange-600 text-white rounded-xl hover:bg-orange-700 transition-colors shadow-lg flex items-center gap-2 font-bold"
              >
                <Download className="h-5 w-5" /> Download
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ClassSlides;
