import { safeJson } from '../utils/api';
import React, { createContext, useContext, useState, useEffect } from 'react';

interface Settings {
  site_name?: string;
  hero_image?: string;
  about_image?: string;
  contact_phone?: string;
  contact_email?: string;
  office_address?: string;
  facebook_url?: string;
  youtube_url?: string;
  instagram_url?: string;
  logo_url?: string;
  developer_name?: string;
  developer_photo_url?: string;
  developer_bio?: string;
  developer_email?: string;
  developer_phone?: string;
  developer_location?: string;
  [key: string]: any;
}

interface SettingsContextType {
  settings: Settings;
  loading: boolean;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem('site_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const siteName = parsed.site_name || 'Jaber Math Care';
        document.title = siteName;
        let ogTitle = document.querySelector("meta[property='og:title']");
        if (!ogTitle) {
          ogTitle = document.createElement('meta');
          ogTitle.setAttribute('property', 'og:title');
          document.head.appendChild(ogTitle);
        }
        ogTitle.setAttribute('content', siteName);
        
        if (parsed.logo_url) {
          let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
          }
          link.href = parsed.logo_url;
          
          let ogImage = document.querySelector("meta[property='og:image']");
          if (!ogImage) {
            ogImage = document.createElement('meta');
            ogImage.setAttribute('property', 'og:image');
            document.head.appendChild(ogImage);
          }
          ogImage.setAttribute('content', parsed.logo_url);
        }
        return parsed;
      } catch (e) {
        return {};
      }
    }
    return {};
  });
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`/api/settings?t=${Date.now()}`);
      if (res.ok) {
        const data = await safeJson(res);
        setSettings(data);
        localStorage.setItem('site_settings', JSON.stringify(data));
        
        // Update document title and favicon
        const siteName = data.site_name || 'Jaber Math Care';
        document.title = siteName;
        let ogTitle = document.querySelector("meta[property='og:title']");
        if (!ogTitle) {
          ogTitle = document.createElement('meta');
          ogTitle.setAttribute('property', 'og:title');
          document.head.appendChild(ogTitle);
        }
        ogTitle.setAttribute('content', siteName);
        
        if (data.logo_url) {
          let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
          }
          link.href = data.logo_url;
          
          let ogImage = document.querySelector("meta[property='og:image']");
          if (!ogImage) {
            ogImage = document.createElement('meta');
            ogImage.setAttribute('property', 'og:image');
            document.head.appendChild(ogImage);
          }
          ogImage.setAttribute('content', data.logo_url);
        }
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
