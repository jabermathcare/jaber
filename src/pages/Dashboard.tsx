import LoadingSpinner from '../components/LoadingSpinner';
import DashboardLoading from '../components/DashboardLoading';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { showAlert } from '../utils/alert';
import { 
  Bell, Calendar, CheckCircle, Award, BookOpen, FileText, PlayCircle, ArrowRight, ExternalLink, Video, Download, GraduationCap, Tag, Phone, User, Image
} from 'lucide-react';

interface DashboardData {
  user: any;
  attendance: any[];
  payments: any[];
  results: any[];
  batch: any;
  slides: any[];
}

const checkIsClassDay = (date: Date, batchDays: string, studentType?: string, hasLiveClass?: boolean) => {
  if (studentType === 'online') return !!hasLiveClass;
  if (!batchDays) return false;
  
  // Handle "Everyday"
  if (batchDays.toLowerCase().includes('everyday')) return true;

  const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
  const dayMapping: Record<string, string> = {
    'Saturday': 'Sat', 'Sunday': 'Sun', 'Monday': 'Mon',
    'Tuesday': 'Tue', 'Wednesday': 'Wed', 'Thursday': 'Thu', 'Friday': 'Fri'
  };
  return batchDays.includes(dayMapping[dayName] || '');
};

const Dashboard = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<any[]>([]);
  const [liveClasses, setLiveClasses] = useState<any[]>([]);
  const [reviewStatus, setReviewStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);
  
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // Poll every 15 seconds on dashboard
    return () => clearInterval(interval);
  }, [token]);

  const handleJoinClass = (lc: any, method: 'app' | 'web' = 'app') => {
    // Mark attendance in background
    fetch('/api/attendance/mark-present', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({
        batch_id: lc.batch_id,
        date: new Date().toLocaleDateString('en-CA'),
        type: 'class'
      })
    }).catch(e => console.error('Error marking attendance:', e));

    if (lc.zoom_link && lc.zoom_link.includes('meet.jit.si')) {
      const roomName = lc.zoom_link.split('/').pop();
      navigate(`/portal/${roomName}`);
      return;
    }

    if (method === 'web') {
      navigate(`/dashboard/zoom/${lc.id}`);
    } else {
      const link = lc.url || lc.zoom_link;
      if (link) {
        const win = window.open(link, '_blank');
        if (!win) {
          showAlert('Popup blocked! Please allow popups for this site to join the class.', 'error');
        }
      } else {
        showAlert('No link provided for this class.');
      }
    }
  };

  const handleMarkAttendance = async () => {
    if (!data?.user?.batch_id) return;
    try {
      const res = await fetch('/api/attendance/mark-present', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          batch_id: data.user.batch_id,
          date: new Date().toLocaleDateString('en-CA'),
          type: 'class'
        })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error('Error marking attendance:', e);
    }
  };

  const fetchData = async () => {
    try {
      const [profileRes, noticesRes, chaptersRes, examsRes, enrollRes, liveRes, slidesRes] = await Promise.all([
        fetch(`/api/my-profile?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/notices?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/chapters?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/exams?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/my-enrollments?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/live-classes?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/class-slides?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (profileRes.ok) {
        const userData = await profileRes.json();
        
        // Sort by date descending
        if (userData.attendance) {
          const attendance = [...userData.attendance];
          const batchDays = userData.user?.batch_days;
          if (batchDays) {
            const enrollmentDate = new Date(userData.user.created_at || userData.user.date_of_admission || new Date());
            const today = new Date();
            
            // Check last 14 days for missed classes
            for (let i = 0; i < 14; i++) {
              const d = new Date();
              d.setDate(today.getDate() - i);
              const dateStr = d.toLocaleDateString('en-CA');
              
              if (d < enrollmentDate) break;
              
              const hasRecord = attendance.find(a => a.date === dateStr && a.type !== 'exam');
              if (!hasRecord && checkIsClassDay(d, batchDays, userData.user.student_type, i === 0 ? liveClasses.length > 0 : false)) {
                attendance.push({
                  date: dateStr,
                  status: 'absent',
                  type: 'class',
                  id: `auto-absent-${dateStr}`
                });
              }
            }
          }
          userData.attendance = attendance.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
        }
        
        // Add slides to data
        if (slidesRes.ok) {
          userData.slides = await slidesRes.json();
        } else {
          userData.slides = [];
        }
        
        setData(userData);

        // Fetch study materials using student ID
        const materialsRes = await fetch(`/api/study-materials/student/${userData.user.id}?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } });
        if (materialsRes.ok) {
          const data = await materialsRes.json();
          setStudyMaterials(Array.isArray(data) ? data : []);
        }
      }

      if (noticesRes.ok) {
        const data = await noticesRes.json();
        setNotices(Array.isArray(data) ? data : []);
      }
      if (chaptersRes.ok) {
        const data = await chaptersRes.json();
        setChapters(Array.isArray(data) ? data : []);
      }
      if (examsRes.ok) {
        const data = await examsRes.json();
        setExams(Array.isArray(data) ? data : []);
      }
      if (enrollRes.ok) {
        const data = await enrollRes.json();
        setEnrollments(Array.isArray(data) ? data : []);
      }
      if (liveRes.ok) {
        const data = await liveRes.json();
        setLiveClasses(Array.isArray(data) ? data : []);
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  if (!data) {
    return <DashboardLoading />;
  }

  return (
    <div className="space-y-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Welcome Section Card */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-900 shadow-2xl shadow-orange-100/50 border border-orange-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/5 rounded-full -mr-48 -mt-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-600/5 rounded-full -ml-32 -mb-32 blur-3xl" />
          
          <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
            <div>
              <h1 className="text-5xl font-black tracking-tight mb-4">
                Welcome back, <span className="text-orange-600">{data.user.name.split(' ')[0]}!</span>
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-slate-500">
                <div className="flex items-center gap-2 bg-orange-50 px-4 py-2 rounded-xl border border-orange-100">
                  <GraduationCap className="h-5 w-5 text-orange-600" />
                  <span className="font-bold text-slate-700">
                    {data.user?.student_type === 'online' 
                      ? (enrollments.find(e => e.course_title)?.course_title || data.user.course_title || 'Online Course') 
                      : (data.user.program_title || data.batch?.name || 'No Program')}
                  </span>
                </div>
                {data.batch && (
                  <div className="flex items-center gap-2 bg-orange-50 px-4 py-2 rounded-xl border border-orange-100">
                    <Calendar className="h-5 w-5 text-orange-600" />
                    <span className="font-bold text-slate-700">{data.batch.batch_days} | {data.batch.batch_time}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {data.batch?.live_class_link && (
                <motion.a 
                  whileHover={{ scale: 1.05, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                  href={data.batch.live_class_link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="bg-orange-600 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 shadow-xl shadow-orange-600/20 transition-all"
                >
                  <PlayCircle className="h-6 w-6" />
                  JOIN LIVE CLASS
                </motion.a>
              )}
              <div className="bg-orange-50 px-8 py-4 rounded-2xl border border-orange-100 flex items-center gap-6 shadow-sm">
                <div>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Today's Status</p>
                  {(() => {
                    const today = new Date().toLocaleDateString('en-CA');
                    const todayRecord = (data.attendance || []).find(a => a.date === today && a.type !== 'exam');
                    
                    const isClassDay = checkIsClassDay(new Date(), data.user?.batch_days, data.user?.student_type, liveClasses.length > 0);

                    if (todayRecord) {
                      const isPresent = todayRecord.status === 'present';
                      return (
                        <div className="flex items-center gap-3">
                          <div className={`w-3.5 h-3.5 rounded-full ${isPresent ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]'}`} />
                          <span className={`text-2xl font-black tracking-tight ${isPresent ? 'text-green-600' : 'text-red-600'}`}>
                            {todayRecord.status.toUpperCase()}
                          </span>
                        </div>
                      );
                    } else if (isClassDay) {
                      return (
                        <button 
                          onClick={handleMarkAttendance}
                          className="flex items-center gap-3 group cursor-pointer hover:opacity-80 transition-all"
                        >
                          <div className="w-3.5 h-3.5 rounded-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse group-hover:scale-125 transition-transform" />
                          <span className="text-2xl font-black text-red-600 uppercase tracking-tight">ABSENT</span>
                        </button>
                      );
                    } else {
                      return (
                        <div className="flex items-center gap-3">
                          <div className="w-3.5 h-3.5 rounded-full bg-slate-300" />
                          <span className="text-2xl font-black text-slate-400 tracking-tight">No Class</span>
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Classes Section */}
        {liveClasses.filter(lc => {
          // Check if user is enrolled in the course, program, or batch
          const isEnrolledInCourse = lc.course_id && (
            String(data.user?.course_id) === String(lc.course_id) ||
            enrollments.some((e: any) => String(e.course_id) === String(lc.course_id) && (e.status === 'approved' || e.status === 'contacted')) || 
            data.user?.enrolled_courses?.some((c: any) => typeof c === 'string' ? String(c) === String(lc.course_id) : String(c.id) === String(lc.course_id))
          );

          const isEnrolledInProgram = lc.program_id && (
            String(data.user?.program_id) === String(lc.program_id) ||
            enrollments.some((e: any) => String(e.program_id) === String(lc.program_id) && (e.status === 'approved' || e.status === 'contacted'))
          );

          const isEnrolledInBatch = lc.batch_id && lc.batch_id !== 'ALL' && (
            String(data.user?.batch_id) === String(lc.batch_id) || 
            String(data.user?.batch_id_2) === String(lc.batch_id) ||
            enrollments.some((e: any) => String(e.batch_id) === String(lc.batch_id) && (e.status === 'approved' || e.status === 'contacted'))
          );

          // Logic for displaying:
          // 1. If it's for everyone
          if (!lc.course_id && !lc.program_id && (!lc.batch_id || lc.batch_id === 'ALL')) return true;

          // 2. If it's for a specific course
          if (lc.course_id && lc.course_id !== 'ALL') {
            return isEnrolledInCourse;
          }

          // 3. If it's for a specific program
          if (lc.program_id && lc.program_id !== 'ALL') {
            if (!isEnrolledInProgram) return false;
            
            // If program matches, check batch
            if (lc.batch_id && lc.batch_id !== 'ALL') {
              return isEnrolledInBatch;
            }
            return true; // Program matches and no specific batch required
          }

          // 4. Fallback
          return false;
        }).length > 0 && (
          <div className="bg-gradient-to-r from-orange-600 to-orange-500 rounded-3xl p-6 text-white shadow-xl shadow-orange-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm animate-pulse">
                  <PlayCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Live Classes Active</h3>
                  <p className="text-orange-100 text-sm">Join your ongoing live session now</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveClasses.filter(lc => {
                const isEnrolledInCourse = lc.course_id && (
                  String(data.user?.course_id) === String(lc.course_id) ||
                  enrollments.some((e: any) => String(e.course_id) === String(lc.course_id) && (e.status === 'approved' || e.status === 'contacted')) || 
                  data.user?.enrolled_courses?.some((c: any) => typeof c === 'string' ? String(c) === String(lc.course_id) : String(c.id) === String(lc.course_id))
                );

                const isEnrolledInProgram = lc.program_id && (
                  String(data.user?.program_id) === String(lc.program_id) ||
                  enrollments.some((e: any) => String(e.program_id) === String(lc.program_id) && (e.status === 'approved' || e.status === 'contacted'))
                );

                const isEnrolledInBatch = lc.batch_id && lc.batch_id !== 'ALL' && (
                  String(data.user?.batch_id) === String(lc.batch_id) || 
                  String(data.user?.batch_id_2) === String(lc.batch_id) ||
                  enrollments.some((e: any) => String(e.batch_id) === String(lc.batch_id) && (e.status === 'approved' || e.status === 'contacted'))
                );

                if (!lc.course_id && !lc.program_id && (!lc.batch_id || lc.batch_id === 'ALL')) return true;

                if (lc.course_id && lc.course_id !== 'ALL') {
                  return isEnrolledInCourse;
                }

                if (lc.program_id && lc.program_id !== 'ALL') {
                  if (!isEnrolledInProgram) return false;
                  
                  if (lc.batch_id && lc.batch_id !== 'ALL') {
                    return isEnrolledInBatch;
                  }
                  return true;
                }

                return false;
              }).map((lc) => (
                <div key={lc.id} className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col gap-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-lg">{lc.title}</h4>
                      <p className="text-xs text-orange-100 uppercase tracking-wider font-bold">
                        {lc.zoom_link?.includes('meet.jit.si') || lc.zoom_link?.includes('8x8.vc') ? 'Custom Live Portal' : lc.zoom_link?.includes('meet.google.com') ? 'Google Meet Session' : 'Zoom Live Session'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => handleJoinClass(lc, 'app')}
                        className="bg-orange-600 text-white border border-white/30 px-8 py-3 rounded-2xl font-bold hover:bg-orange-500 transition-colors shadow-lg text-sm flex items-center gap-2"
                      >
                        <Video className="h-5 w-5" />
                        Join Live Class
                      </button>
                      {(lc.zoom_link?.includes('zoom.us') || lc.zoom_link?.includes('8x8.vc')) && (
                        <button 
                          onClick={() => handleJoinClass(lc, 'web')}
                          className="bg-white/10 text-white border border-white/30 px-6 py-3 rounded-2xl font-bold hover:bg-white/20 transition-colors text-sm flex items-center gap-2"
                        >
                          Join via Web
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {(lc.zoom_id || lc.zoom_password) && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                      {lc.zoom_id && (
                        <div className="bg-white/5 p-2 rounded-lg">
                          <p className="text-[10px] text-orange-100 uppercase font-bold">Meeting ID</p>
                          <p className="font-mono text-sm">{lc.zoom_id}</p>
                        </div>
                      )}
                      {lc.zoom_password && (
                        <div className="bg-white/5 p-2 rounded-lg">
                          <p className="text-[10px] text-orange-100 uppercase font-bold">Passcode</p>
                          <p className="font-mono text-sm">{lc.zoom_password}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results Section */}
        {data.results && data.results.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <Award className="h-7 w-7 text-orange-600" /> Results History
            </h3>
            <div className="glass p-8 rounded-3xl border border-white/60 shadow-xl bg-white/50">
              <div className="space-y-4">
                {data.results.map((result: any) => (
                  <div key={result.id} className="flex justify-between items-center p-4 border-b border-slate-100 last:border-none">
                    <div>
                      <h4 className="font-bold text-slate-900">{result.exam_name}</h4>
                      <p className="text-xs text-slate-500">{result.batch_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-orange-600">{result.marks} / {result.highest_marks}</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest">{new Date(result.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        </motion.div>

        {/* Quick Stats */}
        {data.user?.student_type !== 'online' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {[
              { label: 'Attendance', value: `${Math.round(((data.attendance || []).filter(a => a.status === 'present').length / ((data.attendance || []).length || 1)) * 100)}%`, color: 'orange' },
              { label: 'Total Paid', value: `৳${data.user.paid_amount || 0}`, color: 'green' },
              { label: 'Monthly Fee', value: `৳${data.user.monthly_fee || 0}`, color: 'orange' },
              { label: 'Exams', value: exams.length, color: 'orange' },
              { label: 'Chapters', value: chapters.length, color: 'slate' }
            ].map((stat, i) => (
              <motion.div 
                key={i}
                whileHover={{ y: -10, backgroundColor: 'rgba(255, 255, 255, 0.9)' }}
                className="glass p-6 rounded-[2rem] border border-white/60 shadow-xl transition-all bg-white/40"
              >
                <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">{stat.label}</div>
                <div className={`text-3xl font-black text-${stat.color}-600 tracking-tight`}>{stat.value}</div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Recent Class Slides Section */}
        {data.slides && data.slides.filter((slide: any) => {
          // Check if slide is for everyone
          if (!slide.course_id && !slide.program_id && (!slide.batch_id || slide.batch_id === 'ALL')) return true;
          
          // Check if slide matches student's course
          if (slide.course_id && slide.course_id !== 'ALL') {
            return String(data.user?.course_id) === String(slide.course_id) || 
                   data.user?.enrolled_courses?.some((c: any) => typeof c === 'string' ? String(c) === String(slide.course_id) : String(c.id) === String(slide.course_id)) ||
                   enrollments.some((e: any) => String(e.course_id) === String(slide.course_id) && (e.status === 'approved' || e.status === 'contacted'));
          }

          // Check if slide matches student's program
          if (slide.program_id && slide.program_id !== 'ALL') {
            const isEnrolledInProgram = String(data.user?.program_id) === String(slide.program_id) || 
                                        enrollments.some((e: any) => String(e.program_id) === String(slide.program_id) && (e.status === 'approved' || e.status === 'contacted'));
            if (!isEnrolledInProgram) return false;
            
            if (slide.batch_id && slide.batch_id !== 'ALL') {
              return String(data.user?.batch_id) === String(slide.batch_id) || 
                     String(data.user?.batch_id_2) === String(slide.batch_id) ||
                     enrollments.some((e: any) => String(e.batch_id) === String(slide.batch_id) && (e.status === 'approved' || e.status === 'contacted'));
            }
            return true;
          }
          
          return false;
        }).length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <Image className="h-7 w-7 text-orange-600" /> Recent Class Slides
              </h3>
              <button onClick={() => navigate('/dashboard/class-slides')} className="text-sm font-bold text-orange-600 hover:text-orange-700">View All</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.slides.filter((slide: any) => {
                if (!slide.course_id && !slide.program_id && (!slide.batch_id || slide.batch_id === 'ALL')) return true;
                
                if (slide.course_id && slide.course_id !== 'ALL') {
                  return String(data.user?.course_id) === String(slide.course_id) || 
                         data.user?.enrolled_courses?.some((c: any) => typeof c === 'string' ? String(c) === String(slide.course_id) : String(c.id) === String(slide.course_id)) ||
                         enrollments.some((e: any) => String(e.course_id) === String(slide.course_id) && (e.status === 'approved' || e.status === 'contacted'));
                }

                if (slide.program_id && slide.program_id !== 'ALL') {
                  const isEnrolledInProgram = String(data.user?.program_id) === String(slide.program_id) || 
                                              enrollments.some((e: any) => String(e.program_id) === String(slide.program_id) && (e.status === 'approved' || e.status === 'contacted'));
                  if (!isEnrolledInProgram) return false;
                  
                  if (slide.batch_id && slide.batch_id !== 'ALL') {
                    return String(data.user?.batch_id) === String(slide.batch_id) || 
                           String(data.user?.batch_id_2) === String(slide.batch_id) ||
                           enrollments.some((e: any) => String(e.batch_id) === String(slide.batch_id) && (e.status === 'approved' || e.status === 'contacted'));
                  }
                  return true;
                }
                
                return false;
              }).slice(0, 3).map((slide: any) => (
                <div key={slide.id} onClick={() => navigate('/dashboard/class-slides')} className="glass p-6 rounded-3xl border border-white/60 shadow-xl bg-white/50 flex flex-col gap-4 cursor-pointer hover:scale-[1.02] transition-transform">
                  <img src={slide.image_url} alt="Slide" className="w-full h-48 object-cover rounded-2xl" referrerPolicy="no-referrer" />
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {new Date(slide.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Enrolled Programs & Courses */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl p-8"
          >
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-xl text-orange-600">
                <Award className="h-6 w-6" />
              </div>
              My Enrollments
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {enrollments.map((enroll, i) => (
                <motion.div 
                  key={`enroll-${i}`} 
                  whileHover={{ y: -5, backgroundColor: '#fff' }}
                  className="p-8 bg-white/50 backdrop-blur-md rounded-[2.5rem] border border-white/60 flex flex-col gap-6 transition-all shadow-xl shadow-orange-600/5 group"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-5">
                      <div className="bg-orange-600 p-4 rounded-2xl text-white shadow-2xl shadow-orange-600/30 group-hover:scale-110 transition-transform">
                        {enroll.course_title ? <BookOpen className="h-6 w-6" /> : <GraduationCap className="h-6 w-6" />}
                      </div>
                      <div>
                        <h4 className="font-black text-2xl text-slate-900 tracking-tight leading-tight">
                          {enroll.course_title || enroll.program_title || 'Academic Program'}
                        </h4>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <p className="text-[10px] font-black uppercase tracking-widest text-orange-600">
                            {enroll.student_type === 'online' ? 'Online Course' : (enroll.program_title || 'Registration')}
                          </p>
                          {(enroll.current_class || enroll.class) && (
                            <span className="text-[10px] font-black uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                              Class: {enroll.current_class || enroll.class}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={`p-3 rounded-2xl shadow-lg ${enroll.status === 'approved' || enroll.status === 'contacted' ? 'bg-green-100 text-green-600 shadow-green-100' : 'bg-orange-100 text-orange-600 shadow-orange-100'}`}>
                      <CheckCircle className="h-6 w-6" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fee Status</p>
                      <p className="text-xl font-black text-slate-900 tracking-tight">৳{enroll.admission_fee || enroll.fee || 0}</p>
                    </div>
                    <div className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Monthly</p>
                      <p className="text-xl font-black text-slate-900 tracking-tight">৳{enroll.monthly_fee || 0}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{enroll.status || 'Active'}</span>
                    </div>
                    <Link to="/dashboard/enrollments" className="text-[10px] font-black text-orange-600 uppercase tracking-widest flex items-center gap-1 hover:gap-2 transition-all">
                      Details <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </motion.div>
              ))}
              {enrollments.length === 0 && (
                <div className="col-span-full text-center py-16 bg-slate-50/50 rounded-[2.5rem] border border-dashed border-slate-200">
                  <BookOpen className="h-16 w-16 text-slate-200 mx-auto mb-4" />
                  <h4 className="text-xl font-black text-slate-400">No active enrollments</h4>
                  <p className="text-slate-400 text-sm mt-2">Contact admin if you think this is an error</p>
                  <Link to="/dashboard/enrollments" className="mt-6 inline-flex items-center gap-2 bg-white px-6 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">
                    Check Enrollment Status <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>

          {/* Quick Actions */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl p-8"
          >
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-xl text-orange-600">
                <PlayCircle className="h-6 w-6" />
              </div>
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 h-[calc(100%-4rem)]">
              <Link to="/dashboard/classes" className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 hover:bg-orange-50 hover:border-orange-100 transition-all group shadow-sm hover:shadow-md">
                <PlayCircle className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-slate-700 text-sm">Recorded Classes</span>
              </Link>
              <Link to="/dashboard/materials" className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 hover:bg-orange-50 hover:border-orange-100 transition-all group shadow-sm hover:shadow-md">
                <BookOpen className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-slate-700 text-sm">Study Materials</span>
              </Link>
              <Link to="/dashboard/routines" className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 hover:bg-orange-50 hover:border-orange-100 transition-all group shadow-sm hover:shadow-md">
                <Calendar className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-slate-700 text-sm">Class Routine</span>
              </Link>
              <Link to="/dashboard/notices" className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 hover:bg-orange-50 hover:border-orange-100 transition-all group shadow-sm hover:shadow-md">
                <Bell className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-slate-700 text-sm">Notices</span>
              </Link>
              <Link to="/dashboard/profile" className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 hover:bg-orange-50 hover:border-orange-100 transition-all group shadow-sm hover:shadow-md">
                <User className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-slate-700 text-sm">My Profile</span>
              </Link>
              <Link to="/dashboard/enrollments" className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 hover:bg-orange-50 hover:border-orange-100 transition-all group shadow-sm hover:shadow-md">
                <GraduationCap className="h-8 w-8 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-slate-700 text-sm">Enrollments</span>
              </Link>
            </div>
          </motion.div>
        </div>
          <div className="glass rounded-[2.5rem] border border-white/60 shadow-xl p-8 lg:col-span-2 bg-white/40">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <div className="bg-orange-100 p-2 rounded-xl text-orange-600 shadow-lg shadow-orange-100">
                  <Bell className="h-6 w-6" />
                </div>
                Recent Notices
              </h3>
              <Link to="/notices" className="text-xs font-black text-orange-600 hover:underline uppercase tracking-widest bg-orange-50 px-4 py-2 rounded-xl border border-orange-100">
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {notices
                .filter((n: any) => n.target_audience === 'all' || !n.target_audience || n.target_audience === data.user.student_type)
                .slice(0, 3)
                .map((notice, i) => (
                <Link 
                  key={i} 
                  to="/notices"
                  className="glass rounded-[2rem] shadow-lg overflow-hidden border border-white/60 group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 flex flex-col bg-white/60"
                >
                  <div className="relative h-32 bg-gradient-to-br from-orange-500 to-orange-600 overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:scale-110 transition-transform duration-700">
                      <Bell className="h-20 w-20 text-white" />
                    </div>
                    <div className="absolute inset-0 bg-orange-900/10 group-hover:bg-transparent transition-colors" />
                    <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 bg-white/20 backdrop-blur-md text-white text-[10px] font-black rounded-lg shadow-lg border border-white/30 uppercase tracking-widest">
                          Notice
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-white/90 text-[10px] font-black bg-orange-900/20 px-2 py-1 rounded-lg backdrop-blur-sm uppercase tracking-widest">
                        <Calendar className="h-3 w-3" />
                        {new Date(notice.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-lg font-black text-slate-900 leading-tight mb-3 group-hover:text-orange-600 transition-colors line-clamp-2 tracking-tight">
                      {notice.title}
                    </h3>

                    <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed flex-1 font-medium">
                      {notice.content}
                    </p>

                    <div className="pt-5 mt-4 flex items-center justify-between border-t border-white/60">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Read Full</span>
                      <div className="flex items-center gap-1 text-orange-600 font-black text-[10px] uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                        Details <ArrowRight className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
              {notices.length === 0 && (
                <div className="col-span-full text-center py-10 bg-white/20 rounded-3xl border border-dashed border-slate-200">
                  <Bell className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-black text-xs uppercase tracking-widest">No notices yet</p>
                </div>
              )}
            </div>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Recent Attendance */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl p-8"
          >
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-xl text-orange-600">
                <CheckCircle className="h-6 w-6" />
              </div>
              Recent Attendance
            </h3>
            <div className="space-y-4">
              {(data.attendance || []).slice(0, 5).map((record: any, i: number) => (
                <motion.div 
                  key={i} 
                  whileHover={{ x: 10, backgroundColor: '#fff' }}
                  className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 flex justify-between items-center transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${record.status === 'present' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]' : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)]'}`} />
                    <div>
                      <h4 className="font-black text-slate-800">{new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</h4>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{new Date(record.date).toLocaleDateString('en-US', { weekday: 'long' })}</p>
                    </div>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    record.status === 'present' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                  }`}>
                    {record.status}
                  </span>
                </motion.div>
              ))}
              {(data.attendance || []).length === 0 && (
                <div className="text-center py-10">
                  <Calendar className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 font-bold">No records found</p>
                </div>
              )}
              <Link to="/dashboard/attendance" className="block text-center text-sm font-black text-orange-600 hover:underline mt-4 uppercase tracking-widest">
                View Full History
              </Link>
            </div>
          </motion.div>

          {/* Recent Results */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl p-8"
          >
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-xl text-orange-600">
                <FileText className="h-6 w-6" />
              </div>
              Recent Results
            </h3>
            <div className="space-y-4">
              {data.results.slice(0, 5).map((result, i) => (
                <motion.div 
                  key={i} 
                  whileHover={{ x: 10, backgroundColor: '#fff' }}
                  className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 flex justify-between items-center transition-all"
                >
                  <div>
                    <h4 className="font-black text-slate-800">{result.exam_name}</h4>
                    <p className="text-sm font-medium text-slate-500 mt-1">
                      Marks: <span className="font-black text-orange-600">{result.marks}</span> / {result.total_marks}
                    </p>
                  </div>
                  <div className="text-right bg-white p-3 rounded-2xl border border-slate-100 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Merit Position</p>
                    <p className="text-xl font-black text-orange-600">{result.merit_position ? `#${result.merit_position}` : '-'}</p>
                  </div>
                </motion.div>
              ))}
              {data.results.length === 0 && (
                <div className="text-center py-10">
                  <Award className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 font-bold">No results found</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Study Materials */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl p-8"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-slate-900 flex items-center gap-3">
                <div className="bg-orange-100 p-2 rounded-xl text-orange-600">
                  <BookOpen className="h-6 w-6" />
                </div>
                Study Materials
              </h3>
              <button onClick={() => navigate('/dashboard/materials')} className="text-sm font-bold text-orange-600 hover:text-orange-700">View All</button>
            </div>
            <div className="space-y-4">
              {studyMaterials.slice(0, 3).map((mat, i) => (
                <motion.div 
                  key={i} 
                  whileHover={{ x: 10, backgroundColor: '#fff' }}
                  className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 flex justify-between items-center transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100">
                      <FileText className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800">{mat.title}</h4>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">PDF Document</p>
                    </div>
                  </div>
                  <a 
                    href={mat.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-3 bg-orange-600 text-white rounded-xl shadow-lg shadow-orange-200 hover:bg-orange-700 transition-all hover:scale-110"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </motion.div>
              ))}
              {studyMaterials.length === 0 && (
                <div className="text-center py-10">
                  <BookOpen className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 font-bold">No materials found</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Support / Help */}
          <motion.div 
            whileHover={{ y: -5 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-xl p-8"
          >
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-xl text-orange-600">
                <ExternalLink className="h-6 w-6" />
              </div>
              Need Help?
            </h3>
            <div className="p-6 bg-orange-50 rounded-2xl border border-orange-100 flex flex-col items-center justify-center text-center gap-4 h-[calc(100%-4rem)]">
              <div className="bg-white p-4 rounded-full shadow-md">
                <Phone className="h-8 w-8 text-orange-600" />
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-lg">Contact Support</h4>
                <p className="text-slate-500 text-sm mt-1">Having trouble? Reach out to our support team for assistance.</p>
              </div>
              <Link to="/contact" className="mt-2 px-6 py-3 bg-orange-600 text-white font-bold rounded-xl shadow-md hover:bg-orange-700 transition-colors">
                Contact Us
              </Link>
            </div>
          </motion.div>
        </div>

        {data.user?.student_type !== 'online' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Upcoming Exams */}
          <div className="glass rounded-[2.5rem] border border-white/60 shadow-xl p-8 bg-white/40">
            <h3 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3 tracking-tight">
              <div className="bg-orange-100 p-2 rounded-xl text-orange-600 shadow-lg shadow-orange-100">
                <Calendar className="h-6 w-6" />
              </div>
              Upcoming Exams
            </h3>
            <div className="space-y-4">
              {exams.filter(e => !e.published).slice(0, 3).map((exam, i) => (
                <div key={i} className="p-6 bg-white/60 rounded-2xl border border-white/60 flex justify-between items-center shadow-lg hover:bg-white transition-all group">
                  <div className="flex items-center gap-5">
                    <div className="bg-orange-600 p-3 rounded-xl text-white shadow-lg shadow-orange-100 group-hover:scale-110 transition-transform">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 tracking-tight">{exam.exam_name}</h4>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{new Date(exam.exam_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                  </div>
                  <div className="px-4 py-1.5 bg-orange-50 text-orange-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-orange-100">
                    Exam
                  </div>
                </div>
              ))}
              {exams.length === 0 && (
                <div className="text-center py-10 bg-white/20 rounded-3xl border border-dashed border-slate-200">
                  <Calendar className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-black text-xs uppercase tracking-widest">No exams scheduled</p>
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        {/* Submit Review Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-[2.5rem] border border-white/60 shadow-xl p-10 mt-8 bg-white/40"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <div className="bg-orange-100 p-2 rounded-xl text-orange-600 shadow-lg shadow-orange-100">
                  <Award className="h-6 w-6" />
                </div>
                Submit a Review
              </h3>
              <p className="text-slate-500 mt-2 font-medium">We value your feedback! Share your learning experience with us.</p>
            </div>
          </div>

          <form 
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.target as HTMLFormElement;
              const rating = parseInt((form.elements.namedItem('rating') as HTMLSelectElement).value);
              const comment = (form.elements.namedItem('comment') as HTMLTextAreaElement).value;
              
              try {
                const res = await fetch('/api/reviews', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                  },
                  body: JSON.stringify({
                    student_id: data.user.id,
                    student_name: data.user.name,
                    rating,
                    comment,
                    created_at: new Date().toISOString(),
                    status: 'pending'
                  })
                });
                
                if (res.ok) {
                  setReviewStatus({ type: 'success', message: 'Review submitted successfully!' });
                  form.reset();
                  setTimeout(() => setReviewStatus(null), 5000);
                } else {
                  setReviewStatus({ type: 'error', message: 'Failed to submit review.' });
                  setTimeout(() => setReviewStatus(null), 5000);
                }
              } catch (error) {
                console.error('Error submitting review:', error);
                setReviewStatus({ type: 'error', message: 'An error occurred.' });
                setTimeout(() => setReviewStatus(null), 5000);
              }
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            <div className="space-y-6">
              {reviewStatus && (
                <div className={`p-4 rounded-2xl text-sm font-bold ${reviewStatus.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {reviewStatus.message}
                </div>
              )}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Your Rating</label>
                <div className="relative">
                  <select name="rating" required className="w-full p-5 rounded-2xl bg-white/60 border border-white/60 focus:outline-none focus:ring-4 focus:ring-orange-500/10 transition-all font-black text-slate-900 appearance-none shadow-inner">
                    <option value="5">5 Stars - Excellent</option>
                    <option value="4">4 Stars - Very Good</option>
                    <option value="3">3 Stars - Good</option>
                    <option value="2">2 Stars - Fair</option>
                    <option value="1">1 Star - Poor</option>
                  </select>
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <ArrowRight className="h-5 w-5 rotate-90" />
                  </div>
                </div>
              </div>
              <button 
                type="submit" 
                className="w-full bg-orange-600 text-white px-8 py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition-all shadow-xl shadow-orange-200 active:scale-95 flex items-center justify-center gap-3"
              >
                Submit Review
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Your Experience</label>
              <textarea 
                name="comment" 
                required 
                rows={5} 
                className="w-full p-6 rounded-2xl bg-white/60 border border-white/60 focus:outline-none focus:ring-4 focus:ring-orange-500/10 transition-all font-medium text-slate-700 placeholder:text-slate-300 shadow-inner resize-none"
                placeholder="Tell us what you liked or how we can improve..."
              ></textarea>
            </div>
          </form>
        </motion.div>
      </div>
    );
  };

export default Dashboard;
