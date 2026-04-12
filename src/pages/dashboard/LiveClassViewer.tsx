import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Video, AlertCircle, Loader2, ExternalLink, MonitorPlay, X } from 'lucide-react';
import { safeJson } from '../../utils/api';
import { JitsiMeeting } from '@jitsi/react-sdk';

const LiveClassViewer = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [liveClass, setLiveClass] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isWideMode, setIsWideMode] = useState(false);

  useEffect(() => {
    const fetchClass = async () => {
      try {
        const res = await fetch('/api/live-classes?t=' + Date.now(), {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await safeJson(res);
          const found = data.find((c: any) => c.id === id);
          if (found) {
            setLiveClass(found);
          } else {
            setError('Live class not found');
          }
        }
      } catch (err) {
        setError('Failed to load class details');
      } finally {
        setLoading(false);
      }
    };
    fetchClass();
  }, [id, token]);

  if (loading) {
    return (
      <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center bg-slate-900 rounded-3xl">
        <Loader2 className="h-12 w-12 text-orange-600 animate-spin mb-4" />
        <p className="text-slate-400">Connecting to Live Class...</p>
      </div>
    );
  }

  if (error || !liveClass) {
    return (
      <div className="p-8 text-center bg-slate-900 rounded-3xl h-[calc(100vh-100px)] flex flex-col items-center justify-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Error</h2>
        <p className="text-slate-400 mb-6">{error}</p>
        <button onClick={() => navigate(-1)} className="bg-orange-600 text-white px-8 py-3 rounded-2xl font-bold">Go Back</button>
      </div>
    );
  }

  // Determine if it's a Zoom link or Jitsi link
  const isZoom = liveClass.zoom_link && liveClass.zoom_link.includes('zoom.us');
  
  let jitsiDomain = 'meet.jit.si';
  
  let baseRoomName = liveClass.zoom_id || `Class-${liveClass.id}`;
  if (baseRoomName && baseRoomName.includes('/')) {
    baseRoomName = baseRoomName.split('/').pop() || baseRoomName;
  }
  
  if (!isZoom && liveClass.zoom_link) {
    try {
      const url = new URL(liveClass.zoom_link);
      if (url.hostname === '8x8.vc' || url.hostname === 'meet.jit.si') {
        jitsiDomain = url.hostname;
        const pathParts = url.pathname.substring(1).split('/');
        baseRoomName = pathParts[pathParts.length - 1] || baseRoomName;
      }
    } catch (e) {
      // Ignore URL parse error
    }
  }

  const jitsiRoomName = baseRoomName;

  const getZoomWebClientUrl = () => {
    const meetingId = liveClass.zoom_id?.replace(/\s/g, '');
    const passcode = liveClass.zoom_password;
    const userName = user?.name === 'WS Admin' ? 'Student' : (user?.name || 'Student');
    return `https://zoom.us/wc/${meetingId}/join?pwd=${passcode}&role=0&un=${encodeURIComponent(userName)}`;
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-900 overflow-hidden shadow-2xl">
      <div className="bg-slate-950 p-4 flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="bg-orange-600/20 p-2 rounded-lg">
              <Video className="h-5 w-5 text-orange-500" />
            </div>
            <div>
              <h1 className="text-white font-bold">{liveClass.title}</h1>
              <div className="flex items-center gap-2">
                <p className="text-slate-400 text-[10px] uppercase tracking-wider font-bold">
                  {isZoom ? 'Zoom Embedded Viewer' : 'Jitsi Live Class'}
                </p>
                {liveClass.coaching_name && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-slate-600" />
                    <p className="text-orange-500 text-[10px] uppercase tracking-wider font-bold">{liveClass.coaching_name}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsWideMode(!isWideMode)}
            className={`p-2 rounded-xl transition-all ${isWideMode ? 'bg-orange-600 text-white' : 'bg-white/10 text-slate-400 hover:bg-white/20'}`}
            title="Full Screen Mode"
          >
            <MonitorPlay className="h-5 w-5" />
          </button>
          <a 
            href={liveClass.zoom_link || '#'} 
            target="_blank" 
            rel="noopener noreferrer"
            className="bg-orange-600 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-orange-700 transition-all"
          >
            <ExternalLink className="h-4 w-4" /> Open App
          </a>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        <div className={`flex-1 flex flex-col relative overflow-hidden bg-slate-950 ${isWideMode ? 'fixed inset-0 z-50' : ''}`}>
          {isWideMode && (
            <div className="absolute top-4 left-4 z-50 flex gap-2">
              <button 
                onClick={() => setIsWideMode(false)}
                className="bg-black/60 hover:bg-black/80 text-white p-2 rounded-xl backdrop-blur-md transition-all flex items-center gap-2 text-xs font-bold"
              >
                <X className="h-4 w-4" /> Exit Full Screen
              </button>
            </div>
          )}
          
          {isZoom ? (
            <iframe 
              src={getZoomWebClientUrl()}
              className="w-full h-full border-0 relative z-10"
              allow="camera; microphone; fullscreen; display-capture; autoplay"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
              title="Live Meeting"
              allowFullScreen
            ></iframe>
          ) : (
            <div className="w-full h-full min-h-[400px] relative z-10">
              <JitsiMeeting
                domain={jitsiDomain}
                roomName={jitsiRoomName}
                configOverwrite={{
                  startWithAudioMuted: true,
                  startWithVideoMuted: true,
                  disableModeratorIndicator: true,
                  prejoinPageEnabled: false,
                }}
                interfaceConfigOverwrite={{
                  DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
                  SHOW_CHROME_EXTENSION_BANNER: false,
                }}
                userInfo={{
                  displayName: user?.name || 'Student',
                  email: user?.email || ''
                }}
                getIFrameRef={(iframeRef) => {
                  iframeRef.style.height = '100%';
                  iframeRef.style.width = '100%';
                  iframeRef.style.border = 'none';
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveClassViewer;

