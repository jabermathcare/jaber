import { showAlert } from '../utils/alert';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Phone, MapPin, Send, CheckCircle, Loader } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const Contact = () => {
  const { settings } = useSettings();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    current_class: '',
    school_name: '',
    college_name: '',
    subject: 'Contact Form Submission',
    message: '',
    is_read: false
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/messages?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!res.ok) {
        throw new Error('Failed to send message');
      }

      setIsSuccess(true);
      setFormData({ name: '', email: '', subject: 'Contact Form Submission', message: '', is_read: false });
      setTimeout(() => setIsSuccess(false), 5000);
    } catch (error) {
      console.error("Error sending message:", error);
      showAlert('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-12 pb-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="section-title">Get in Touch</h1>
          <p className="section-subtitle">
            Have questions? We're here to help you on your math journey.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-12"
        >
          {/* Contact Info */}
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-6">
                Contact Information
              </h2>
              <p className="text-slate-500 text-lg">
                Have questions about our courses or admission process? We're here to help.
              </p>
            </div>

            <div className="space-y-6">
              <motion.div 
                whileHover={{ x: 10 }}
                className="glass-card p-8 flex items-center space-x-6"
              >
                <div className="bg-orange-100 p-4 rounded-2xl text-orange-600">
                  <Phone className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-slate-900 font-bold text-lg">Phone</h3>
                  <p className="text-slate-600 font-medium">{settings.contact_phone || '+880 1234 567890'}</p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ x: 10 }}
                className="glass-card p-8 flex items-center space-x-6"
              >
                <div className="bg-orange-100 p-4 rounded-2xl text-orange-600">
                  <Mail className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-slate-900 font-bold text-lg">Email</h3>
                  <p className="text-slate-600 font-medium">{settings.contact_email || 'contact@jabermathcare.com'}</p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ x: 10 }}
                className="glass-card p-8 flex items-start space-x-6"
              >
                <div className="bg-orange-100 p-4 rounded-2xl text-orange-600 mt-1">
                  <MapPin className="h-7 w-7" />
                </div>
                <div className="w-full">
                  <h3 className="text-slate-900 font-bold text-lg">Campus 1</h3>
                  <p className="text-slate-600 font-medium whitespace-pre-line">{settings.office_address || 'Farmgate, Dhaka, Bangladesh'}</p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ x: 10 }}
                className="glass-card p-8 flex items-start space-x-6"
              >
                <div className="bg-orange-100 p-4 rounded-2xl text-orange-600 mt-1">
                  <MapPin className="h-7 w-7" />
                </div>
                <div className="w-full">
                  <h3 className="text-slate-900 font-bold text-lg">Campus 2</h3>
                  <p className="text-slate-600 font-medium whitespace-pre-line">{settings.office_address_2 || 'Mouchak, Dhaka, Bangladesh'}</p>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="glass-card p-10 relative overflow-hidden">
            <AnimatePresence>
              {isSuccess && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="absolute inset-0 bg-white/95 backdrop-blur-md z-20 flex flex-col items-center justify-center p-8 text-center rounded-2xl"
                >
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 12 }}
                    className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6"
                  >
                    <CheckCircle className="h-12 w-12" />
                  </motion.div>
                  <h3 className="text-3xl font-black text-slate-900 mb-2">Message Sent!</h3>
                  <p className="text-slate-600 font-medium">We will get back to you soon.</p>
                </motion.div>
              )}
            </AnimatePresence>
            
            <h2 className="text-2xl font-black text-orange-600 mb-8 tracking-tight">Send us a Message</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Phone Number</label>
                  <input
                    type="tel"
                    className="glass-input"
                    placeholder="+880 1234 567890"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Current Class</label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="Class 10"
                    value={formData.current_class}
                    onChange={(e) => setFormData({ ...formData, current_class: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">School Name</label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="School Name"
                    value={formData.school_name}
                    onChange={(e) => setFormData({ ...formData, school_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">College Name</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="College Name"
                  value={formData.college_name}
                  onChange={(e) => setFormData({ ...formData, college_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                <input
                  type="email"
                  className="glass-input"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Message</label>
                <textarea
                  className="glass-input h-40 resize-none"
                  placeholder="How can we help you?"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                ></textarea>
              </div>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit" 
                disabled={isSubmitting} 
                className="glass-btn w-full"
              >
                {isSubmitting ? (
                  <Loader className="h-5 w-5 animate-spin" />
                ) : (
                  <><Send className="h-5 w-5" /> Send Message</>
                )}
              </motion.button>
            </form>
          </div>
        </motion.div>

        {/* Map Section */}
        {(settings.map_embed_code || settings.map_embed_code_2) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-8"
          >
            {settings.map_embed_code && (
              <div className="bg-white p-4 rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
                <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-orange-600" /> Campus 1 Location
                </h3>
                <div className="aspect-video w-full rounded-xl overflow-hidden shadow-inner bg-slate-100 h-[350px] [&>iframe]:w-full [&>iframe]:h-full" dangerouslySetInnerHTML={{ __html: settings.map_embed_code }} />
              </div>
            )}

            {settings.map_embed_code_2 && (
              <div className="bg-white p-4 rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
                <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-orange-600" /> Campus 2 Location
                </h3>
                <div className="aspect-video w-full rounded-xl overflow-hidden shadow-inner bg-slate-100 h-[350px] [&>iframe]:w-full [&>iframe]:h-full" dangerouslySetInnerHTML={{ __html: settings.map_embed_code_2 }} />
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Contact;
