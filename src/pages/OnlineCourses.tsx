import { safeJson } from '../utils/api';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, CheckCircle2, X, Send, Copy, Clock, PlayCircle, UserPlus } from 'lucide-react';
import { showAlert } from '../utils/alert';

const OnlineCourses = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [recordedClasses, setRecordedClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [selectedCourseIdForDesc, setSelectedCourseIdForDesc] = useState<string[]>([]);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    gmail: '',
    password: '',
    transaction_id: '',
    payment_number: '',
    payment_method: '',
    admission_month: '',
    extra_payment: '0',
    profile_pic: ''
  });

  useEffect(() => {
    if (selectedCourse) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [selectedCourse]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { // 500KB limit
        showAlert('Image size should be less than 500KB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, profile_pic: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const [settings, setSettings] = useState<any>({});

  useEffect(() => {
    const fetchCoursesAndSettings = async () => {
      try {
        const [coursesRes, settingsRes, recordedRes, batchesRes] = await Promise.all([
          fetch(`/api/courses?t=${Date.now()}`),
          fetch(`/api/public/settings?t=${Date.now()}`),
          fetch(`/api/web-recorded-classes?t=${Date.now()}`),
          fetch(`/api/batches?t=${Date.now()}`)
        ]);
        
        if (coursesRes.ok) {
          const data = await safeJson(coursesRes);
          setCourses(Array.isArray(data) ? data : []);
        }
        if (settingsRes.ok) {
          const data = await safeJson(settingsRes);
          setSettings(data);
        }
        if (recordedRes.ok) {
          const data = await safeJson(recordedRes);
          setRecordedClasses(Array.isArray(data) ? data : []);
        }
        if (batchesRes.ok) {
          const data = await safeJson(batchesRes);
          setBatches(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCoursesAndSettings();
  }, []);

  const getCourseClassCount = (courseId: string) => {
    return recordedClasses.filter(c => c.course_id === courseId).length;
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsEnrolling(true);
    try {
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          course_id: selectedCourse.id,
          course_title: selectedCourse.title,
          status: 'pending'
        })
      });
      if (res.ok) {
        setIsSuccess(true);
        setTimeout(() => {
          setIsSuccess(false);
          setSelectedCourse(null);
          setFormData({ 
            name: '', 
            phone: '', 
            gmail: '', 
            password: '', 
            transaction_id: '', 
            payment_number: '', 
            payment_method: '',
            admission_month: '', 
            extra_payment: '0', 
            profile_pic: '' 
          });
        }, 3000);
      } else {
        const err = await res.json();
        showAlert(err.error || 'Failed to submit enrollment. Please try again.');
      }
    } catch (error) {
      console.error(error);
      showAlert('An error occurred. Please try again.');
    } finally {
      setIsEnrolling(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 pt-12 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="h-10 w-64 bg-slate-200 rounded-lg mx-auto mb-4 animate-pulse"></div>
          <div className="h-4 w-96 bg-slate-200 rounded-lg mx-auto animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/60 bg-white h-96 animate-pulse">
              <div className="h-48 bg-slate-200/50"></div>
              <div className="p-6 space-y-4">
                <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                <div className="h-4 bg-slate-200 rounded w-full"></div>
                <div className="h-12 bg-slate-200 rounded w-full"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pt-12 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="section-title">Online Courses</h1>
          <p className="section-subtitle">
            Learn from anywhere with our premium recorded and live courses.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {courses.map((course, index) => (
            <motion.div 
              key={course.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="glass rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/60 bg-white group"
            >
              <div className="h-48 bg-slate-200 relative overflow-hidden">
                <img 
                  src={course.image_url || `https://picsum.photos/seed/course${course.id}/800/600`} 
                  alt={course.title} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 left-4 glass bg-white/60 backdrop-blur-md text-slate-800 text-xs font-black h-8 w-8 flex items-center justify-center rounded-full shadow-lg border border-white/60">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="absolute top-4 right-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg border border-orange-400/50">
                  PREMIUM
                </div>
              </div>
              <div className="p-8">
                <h3 className="text-xl font-black text-slate-900 mb-3 tracking-tight">{course.title}</h3>
                <div className="relative">
                  <div className={`text-slate-600 text-sm mb-6 whitespace-pre-wrap leading-relaxed ${!selectedCourseIdForDesc.includes(course.id) ? 'line-clamp-3' : ''}`}>
                    {course.description}
                  </div>
                  {course.description && course.description.length > 100 && (
                    <button 
                      onClick={() => {
                        if (selectedCourseIdForDesc.includes(course.id)) {
                          setSelectedCourseIdForDesc(selectedCourseIdForDesc.filter(id => id !== course.id));
                        } else {
                          setSelectedCourseIdForDesc([...selectedCourseIdForDesc, course.id]);
                        }
                      }}
                      className="text-orange-600 text-[10px] font-black uppercase tracking-widest hover:underline mb-4 block"
                    >
                      {selectedCourseIdForDesc.includes(course.id) ? 'Show Less' : 'See More'}
                    </button>
                  )}
                </div>
                
                <div className="flex items-center gap-4 mb-8 bg-white/40 backdrop-blur-sm p-4 rounded-2xl border border-white/60 shadow-inner">
                  <div className="flex items-center gap-3 text-slate-600 flex-1">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-orange-600 shadow-sm border border-white/60">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-black text-slate-800">{course.duration || 'N/A'}</div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Duration</div>
                    </div>
                  </div>
                  <div className="w-px h-10 bg-slate-200/60"></div>
                  <div className="flex items-center gap-3 text-slate-600 flex-1 justify-end">
                    <div className="text-right">
                      <div className="text-sm font-black text-slate-800">{course.lecture_count || getCourseClassCount(course.id)}</div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Lectures</div>
                    </div>
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-orange-600 shadow-sm border border-white/60">
                      <PlayCircle className="h-5 w-5" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-8">
                  <div className="flex flex-col">
                    <div className="text-emerald-600 font-black text-3xl tracking-tight">
                      {course.price && Number(course.price) > 0 ? `৳${course.price}` : 'Free'}
                    </div>
                    <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                      Course Fee
                    </div>
                  </div>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedCourse(course)}
                  className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-black py-4 rounded-xl transition-all shadow-lg shadow-orange-500/30 active:scale-95 flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
                >
                  <UserPlus className="h-4 w-4" /> Enroll Now
                </motion.button>
              </div>
            </motion.div>
          ))}
          
          {courses.length === 0 && (
            <div className="col-span-full text-center py-20 text-slate-500">
              <BookOpen className="h-16 w-16 mx-auto text-slate-300 mb-4" />
              <p className="text-xl">New courses are coming soon.</p>
            </div>
          )}
        </div>
      </div>

      {/* Enrollment Modal */}
      <AnimatePresence>
        {selectedCourse && (
          <div 
            className="fixed inset-0 z-[10000] flex items-start justify-center p-4 pt-24 bg-slate-900/40 backdrop-blur-sm overflow-y-auto scrollbar-hide"
            onClick={() => setSelectedCourse(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              {isSuccess ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-12 text-center space-y-6 overflow-y-auto"
                >
                  <motion.div 
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
                    className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto"
                  >
                    <CheckCircle2 className="h-14 w-14" />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <h2 className="text-3xl font-bold text-slate-900 mb-2">Registration Successful!</h2>
                    <p className="text-slate-600 text-lg">We will contact you shortly for further details.</p>
                  </motion.div>
                </motion.div>
              ) : (
                <>
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center flex-shrink-0">
                    <h2 className="text-xl font-bold text-slate-800">Enrollment Form</h2>
                    <button onClick={() => { console.log('Selected Course:', selectedCourse); setSelectedCourse(null); }} className="text-slate-400 hover:text-slate-600">
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  <form onSubmit={handleEnroll} className="p-6 space-y-4 overflow-y-auto scrollbar-hide">
                    <div className="flex flex-col items-center mb-6">
                      <div className="w-24 h-24 bg-slate-100 rounded-full overflow-hidden mb-2 border-2 border-orange-500">
                        {formData.profile_pic ? (
                          <img src={formData.profile_pic} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <BookOpen className="h-10 w-10" />
                          </div>
                        )}
                      </div>
                      <label className="text-xs font-bold text-orange-600 cursor-pointer hover:text-orange-700">
                        Upload Profile Picture
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </label>
                    </div>
                    <div className="space-y-6">
                      <div className="border-b border-slate-100 pb-2">
                        <h3 className="text-lg font-bold text-slate-800">Personal Information</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                          <input 
                            type="text" 
                            required
                            placeholder="Enter your full name"
                            className="glass-input"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Mobile Number</label>
                          <input 
                            type="tel" 
                            required
                            placeholder="01XXXXXXXXX"
                            className="glass-input"
                            value={formData.phone}
                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Gmail</label>
                          <input 
                            type="email" 
                            required
                            placeholder="Enter your Gmail address"
                            className="glass-input"
                            value={formData.gmail}
                            onChange={(e) => setFormData({...formData, gmail: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Login Password</label>
                          <input 
                            type="password" 
                            required
                            placeholder="Create a password"
                            className="glass-input"
                            value={formData.password}
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="border-b border-slate-100 pb-2">
                        <h3 className="text-lg font-bold text-slate-800">Payment Details</h3>
                        <p className="text-sm text-slate-500 mt-1">Please pay the admission fee of ৳{selectedCourse.admission_fee || 0} to one of the following numbers and provide the details below.</p>
                        <div className="mt-3 space-y-1 text-sm font-medium text-slate-700 bg-orange-50 p-3 rounded-lg border border-orange-100">
                          {settings.bkash_number && <div><span className="font-bold text-pink-600">bKash:</span> {settings.bkash_number}</div>}
                          {settings.nagad_number && <div><span className="font-bold text-orange-600">Nagad:</span> {settings.nagad_number}</div>}
                          {settings.rocket_number && <div><span className="font-bold text-purple-600">Rocket:</span> {settings.rocket_number}</div>}
                          {!settings.bkash_number && !settings.nagad_number && !settings.rocket_number && <div>Please contact admin for payment details.</div>}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Payment Method</label>
                          <select 
                            required
                            className="glass-input"
                            value={formData.payment_method}
                            onChange={(e) => setFormData({...formData, payment_method: e.target.value})}
                          >
                            <option value="">Select Method</option>
                            <option value="Bkash">Bkash</option>
                            <option value="Nagad">Nagad</option>
                            <option value="Rocket">Rocket</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Payment Number</label>
                          <input 
                            type="tel" 
                            required
                            placeholder="Number you paid from"
                            className="glass-input"
                            value={formData.payment_number}
                            onChange={(e) => setFormData({...formData, payment_number: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Transaction ID</label>
                          <input 
                            type="text" 
                            required
                            placeholder="Enter transaction ID"
                            className="glass-input"
                            value={formData.transaction_id}
                            onChange={(e) => setFormData({...formData, transaction_id: e.target.value})}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1">Admission Month</label>
                          <select 
                            required
                            className="glass-input"
                            value={formData.admission_month}
                            onChange={(e) => setFormData({...formData, admission_month: e.target.value})}
                          >
                            <option value="">Select Month</option>
                            {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input type="checkbox" required className="mt-1 rounded text-orange-600 focus:ring-orange-500" />
                        <span className="text-sm text-slate-600">
                          I agree to the <a href="#" className="text-orange-600 hover:underline">Terms and Conditions</a>. After admin approval, I will be able to log in using the provided Gmail address.
                        </span>
                      </label>
                    </div>
                    <div className="pt-4 flex gap-3">
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={() => setSelectedCourse(null)}
                        className="flex-1 bg-slate-100 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-colors"
                      >
                        Cancel
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={isEnrolling}
                        className="flex-1 bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                      >
                        {isEnrolling ? 'Submitting...' : <><Send className="h-4 w-4" /> Submit Application</>}
                      </motion.button>
                    </div>
                  </form>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default OnlineCourses;
