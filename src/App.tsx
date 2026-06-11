/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Search, 
  Heart, 
  Tv, 
  Trash2, 
  Edit, 
  Plus, 
  ShieldAlert, 
  LogIn, 
  LogOut, 
  Home, 
  ChevronRight, 
  Loader2, 
  Eye, 
  EyeOff, 
  Upload, 
  FileCode, 
  Download, 
  Database,
  Grid,
  Info,
  Bell,
  X,
  MoreVertical,
  Sun,
  Moon,
  Facebook,
  Youtube,
  MessageSquare
} from 'lucide-react';
import { Channel, Category } from './types.ts';
import { initialChannels } from './data/initialChannels.ts';
import { initialNotices } from './data/initialNotices.ts';

// Standard Categories
const CATEGORIES: Category[] = ['News', 'Sports', 'Entertainment', 'Kids', 'Islamic'];

// HLS.js dynamic script injection helper
const HLS_CDN = "https://cdn.jsdelivr.net/npm/hls.js@1.4.12/dist/hls.min.js";

export default function App() {
  // Global State
  const [channels, setChannels] = useState<Channel[]>(() => {
    try {
      const cached = localStorage.getItem('a1_livetv_channels_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Self-healing upgrade for client-side localStorage
          if (parsed.length < 80) {
            localStorage.setItem('a1_livetv_channels_cache', JSON.stringify(initialChannels));
            return initialChannels;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return initialChannels;
  });
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [currentView, setCurrentView] = useState<'home' | 'watch' | 'admin-login' | 'admin-dashboard' | 'php-source'>('home');
  const [selectedChannelId, setSelectedChannelId] = useState<number | null>(null);
  
  // Navigation Filters
  const [activeCategory, setActiveCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Storage states (localStorage)
  const [favorites, setFavorites] = useState<Channel[]>([]);
  const [recents, setRecents] = useState<Channel[]>([]);
  
  // Authentication states
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  
  // Admin Form details (Add/Edit Channel)
  const [adminFormMode, setAdminFormMode] = useState<'list' | 'add' | 'edit'>('list');
  const [selectedAdminChannel, setSelectedAdminChannel] = useState<Channel | null>(null);
  const [formName, setFormName] = useState('');
  const [formLogo, setFormLogo] = useState('');
  const [formStreamUrl, setFormStreamUrl] = useState('');
  const [formCategory, setFormCategory] = useState<Category>('News');
  const [formStatus, setFormStatus] = useState<'active' | 'inactive'>('active');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Notice board states
  const [notices, setNotices] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('a1_livetv_notices_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return initialNotices;
  });
  const [loadingNotices, setLoadingNotices] = useState(false);
  const [adminTab, setAdminTab] = useState<'channels' | 'notices' | 'settings'>('channels');
  const [adminNoticeMode, setAdminNoticeMode] = useState<'list' | 'add' | 'edit'>('list');
  const [selectedAdminNotice, setSelectedAdminNotice] = useState<any | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeType, setNoticeType] = useState<'info' | 'warning' | 'danger' | 'success'>('info');
  const [noticeActive, setNoticeActive] = useState(true);
  const [noticeFormError, setNoticeFormError] = useState('');
  const [noticeFormSuccess, setNoticeFormSuccess] = useState('');

  // Acknowledged/dismissed notices to control popups
  const [dismissedNoticeIds, setDismissedNoticeIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('frendz_way_dismissed_notices');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });
  const [activePopupNotice, setActivePopupNotice] = useState<any | null>(null);
  const [showNoticeBoardModal, setShowNoticeBoardModal] = useState(false);

  // Theme and Settings states
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('frendz_way_theme');
      if (saved === 'light') return 'light';
    } catch (e) {
      console.error(e);
    }
    return 'dark';
  });

  const [settings, setSettings] = useState({
    facebook: 'https://facebook.com',
    youtube: 'https://youtube.com',
    whatsapp: 'https://wa.me/88000000000'
  });

  const [settingsFacebook, setSettingsFacebook] = useState('');
  const [settingsYoutube, setSettingsYoutube] = useState('');
  const [settingsWhatsapp, setSettingsWhatsapp] = useState('');
  const [saveSettingsSuccess, setSaveSettingsSuccess] = useState('');
  const [saveSettingsError, setSaveSettingsError] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [showDropdown, setShowDropdown] = useState(false);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('frendz_way_theme', nextTheme);
  };

  const fetchSettingsOnLaunch = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        setSettingsFacebook(data.facebook || '');
        setSettingsYoutube(data.youtube || '');
        setSettingsWhatsapp(data.whatsapp || '');
      }
    } catch (e) {
      console.error('Failed to pre-fetch settings from API, using defaults', e);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSettingsSuccess('');
    setSaveSettingsError('');
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facebook: settingsFacebook,
          youtube: settingsYoutube,
          whatsapp: settingsWhatsapp
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        setSaveSettingsSuccess('Settings updated successfully!');
      } else {
        setSaveSettingsError('Failed to save settings on server.');
      }
    } catch (e) {
      console.error(e);
      setSaveSettingsError('Connection failed.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Automatically trigger popup when notices pull finishes or updates
  useEffect(() => {
    const activeAndUndismissed = notices.filter(n => n.active && !dismissedNoticeIds.includes(n.id));
    if (activeAndUndismissed.length > 0) {
      // Show the latest undismissed active notice
      const latest = activeAndUndismissed[activeAndUndismissed.length - 1];
      setActivePopupNotice(latest);
    } else {
      setActivePopupNotice(null);
    }
  }, [notices, dismissedNoticeIds]);

  // Near real-time background notification fetch interval (every 8.5 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchNotices();
    }, 8500);
    return () => clearInterval(interval);
  }, []);
  
  // PHP Source code explorer state
  const [activePhpFile, setActivePhpFile] = useState<string>('setup.sql');

  // Video element player ref
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsInstanceRef = useRef<any>(null);

  // Local helper storage writers for client-only fallback scenarios
  const writeChannelsLocal = (updatedList: Channel[]) => {
    setChannels(updatedList);
    localStorage.setItem('a1_livetv_channels_cache', JSON.stringify(updatedList));
  };

  const writeNoticesLocal = (updatedNotices: any[]) => {
    setNotices(updatedNotices);
    localStorage.setItem('a1_livetv_notices_cache', JSON.stringify(updatedNotices));
  };

  // Fetch Channels on launch
  const fetchChannels = async () => {
    try {
      // Don't show global loading indicator if channels list is already populated with defaults/cache
      if (channels.length === 0) {
        setLoadingChannels(true);
      }
      const res = await fetch('/api/channels');
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data) && data.length > 0) {
          writeChannelsLocal(data);
          return;
        }
      }
    } catch (e) {
      console.error('Failed to load channels API, using cached state', e);
    } finally {
      setLoadingChannels(false);
    }
  };

  // Fetch Notices on launch
  const fetchNotices = async () => {
    try {
      if (notices.length === 0) {
        setLoadingNotices(true);
      }
      const res = await fetch('/api/notices');
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data)) {
          writeNoticesLocal(data);
        }
      }
    } catch (e) {
      console.error('Failed to load notices API, using cached state', e);
    } finally {
      setLoadingNotices(false);
    }
  };

  useEffect(() => {
    fetchChannels();
    fetchNotices();
    fetchSettingsOnLaunch();
    
    // Load local storage states
    try {
      const storedFavs = localStorage.getItem('a1_livetv_favorites');
      if (storedFavs) setFavorites(JSON.parse(storedFavs));
      
      const storedRecs = localStorage.getItem('a1_livetv_recents');
      if (storedRecs) setRecents(JSON.parse(storedRecs));
    } catch(e) {
      console.error('Failed to read LocalStorage', e);
    }

    // Embed HLS script dynamically in document head if not present
    if (!document.getElementById('hls-script')) {
      const script = document.createElement('script');
      script.id = 'hls-script';
      script.src = HLS_CDN;
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  // Sync theme selection to document body and layout wrapper
  useEffect(() => {
    try {
      if (theme === 'light') {
        document.body.style.backgroundColor = '#f9fafb';
        document.body.style.color = '#111827';
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      } else {
        document.body.style.backgroundColor = '#0f1014';
        document.body.style.color = '#f3f4f6';
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      }
    } catch (e) {
      console.error('Failed to update body classes dynamically', e);
    }
  }, [theme]);

  // Update channels persistence
  const handleToggleStatus = async (id: number) => {
    const ch = channels.find(c => c.id === id);
    if (!ch) return;
    const updatedStatus = ch.status === 'active' ? 'inactive' : 'active';
    let succeeded = false;
    try {
      const res = await fetch(`/api/channels/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: updatedStatus })
      });
      if (res.ok) {
        fetchChannels();
        succeeded = true;
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      const updated = channels.map(c => c.id === id ? { ...c, status: updatedStatus } : c);
      writeChannelsLocal(updated);
    }
  };

  const handleDeleteChannel = async (id: number) => {
    if (!confirm('Warning: Are you sure you want to permanently remove this IPTV channel?')) return;
    let succeeded = false;
    try {
      const res = await fetch(`/api/channels/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchChannels();
        succeeded = true;
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      const updated = channels.filter(c => c.id !== id);
      writeChannelsLocal(updated);
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm('This will revert the local channels database back to the default pre-seeded 80 channels. Continue?')) return;
    let succeeded = false;
    try {
      const res = await fetch('/api/admin/reset-db', { method: 'POST' });
      if (res.ok) {
        fetchChannels();
        succeeded = true;
        alert('Database restored successfully.');
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      writeChannelsLocal(initialChannels);
      alert('Local database state restored successfully.');
    }
  };

  // Process Admin Form submitting
  const handleSaveChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formName.trim() || !formStreamUrl.trim() || !formCategory) {
      setFormError('Please fill out all required attributes.');
      return;
    }

    const payload = {
      name: formName.trim(),
      logo: formLogo.trim() || "https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80",
      stream_url: formStreamUrl.trim(),
      category: formCategory,
      status: formStatus
    };

    let succeeded = false;
    try {
      let res;
      if (adminFormMode === 'add') {
        res = await fetch('/api/channels', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        // Edit Mode
        res = await fetch(`/api/channels/${selectedAdminChannel?.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        setFormSuccess(adminFormMode === 'add' ? 'Channel listed successfully!' : 'Changes saved successfully!');
        fetchChannels();
        succeeded = true;
        setTimeout(() => {
          setAdminFormMode('list');
          resetFormFields();
        }, 1500);
      } else {
        console.warn('API returned non-ok status, falling back to local storage.');
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      if (adminFormMode === 'add') {
        const nextId = channels.length > 0 ? Math.max(...channels.map(c => c.id)) + 1 : 1;
        const newCh = { id: nextId, ...payload };
        writeChannelsLocal([...channels, newCh]);
        setFormSuccess('Channel listed successfully (saved locally)!');
      } else {
        const updated = channels.map(c => c.id === selectedAdminChannel?.id ? { ...c, ...payload } : c);
        writeChannelsLocal(updated);
        setFormSuccess('Changes saved successfully (saved locally)!');
      }
      setTimeout(() => {
        setAdminFormMode('list');
        resetFormFields();
      }, 1500);
    }
  };

  const resetFormFields = () => {
    setFormName('');
    setFormLogo('');
    setFormStreamUrl('');
    setFormCategory('News');
    setFormStatus('active');
    setSelectedAdminChannel(null);
  };

  const startEditChannel = (ch: Channel) => {
    setSelectedAdminChannel(ch);
    setFormName(ch.name);
    setFormLogo(ch.logo);
    setFormStreamUrl(ch.stream_url);
    setFormCategory(ch.category as Category);
    setFormStatus(ch.status);
    setAdminFormMode('edit');
  };

  // Favorites Handlers
  const toggleFavorite = (event: React.MouseEvent, ch: Channel) => {
    event.preventDefault();
    event.stopPropagation();
    
    let updated: Channel[];
    if (favorites.some(f => f.id === ch.id)) {
      updated = favorites.filter(f => f.id !== ch.id);
    } else {
      updated = [...favorites, ch];
    }
    setFavorites(updated);
    localStorage.setItem('a1_livetv_favorites', JSON.stringify(updated));
  };

  // Notice Board Form handlers
  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeFormError('');
    setNoticeFormSuccess('');

    if (!noticeTitle.trim() || !noticeMessage.trim()) {
      setNoticeFormError('Please fill out notice title and message content.');
      return;
    }

    const payload = {
      title: noticeTitle.trim(),
      message: noticeMessage.trim(),
      type: noticeType,
      active: noticeActive
    };

    let succeeded = false;
    try {
      let res;
      if (adminNoticeMode === 'add') {
        res = await fetch('/api/notices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`/api/notices/${selectedAdminNotice?.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        setNoticeFormSuccess(adminNoticeMode === 'add' ? 'Notice published successfully!' : 'Changes saved successfully!');
        fetchNotices();
        succeeded = true;
        setTimeout(() => {
          setAdminNoticeMode('list');
          resetNoticeFormFields();
        }, 1500);
      } else {
        console.warn('API returned non-ok status, falling back to local storage.');
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      if (adminNoticeMode === 'add') {
        const nextId = notices.length > 0 ? Math.max(...notices.map(n => n.id)) + 1 : 1;
        const newNotice = { id: nextId, created_at: new Date().toISOString(), ...payload };
        writeNoticesLocal([...notices, newNotice]);
        setNoticeFormSuccess('Notice published successfully (saved locally)!');
      } else {
        const updated = notices.map(n => n.id === selectedAdminNotice?.id ? { ...n, ...payload } : n);
        writeNoticesLocal(updated);
        setNoticeFormSuccess('Changes saved successfully (saved locally)!');
      }
      setTimeout(() => {
        setAdminNoticeMode('list');
        resetNoticeFormFields();
      }, 1500);
    }
  };

  const resetNoticeFormFields = () => {
    setNoticeTitle('');
    setNoticeMessage('');
    setNoticeType('info');
    setNoticeActive(true);
    setSelectedAdminNotice(null);
  };

  const startEditNotice = (n: any) => {
    setSelectedAdminNotice(n);
    setNoticeTitle(n.title);
    setNoticeMessage(n.message);
    setNoticeType(n.type);
    setNoticeActive(n.active);
    setAdminNoticeMode('edit');
  };

  const handleToggleNoticeStatus = async (id: number) => {
    const n = notices.find(item => item.id === id);
    if (!n) return;
    let succeeded = false;
    try {
      const res = await fetch(`/api/notices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !n.active })
      });
      if (res.ok) {
        fetchNotices();
        succeeded = true;
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      const updated = notices.map(item => item.id === id ? { ...item, active: !item.active } : item);
      writeNoticesLocal(updated);
    }
  };

  const handleDeleteNotice = async (id: number) => {
    if (!confirm('Are you sure you want to permanently delete this notice?')) return;
    let succeeded = false;
    try {
      const res = await fetch(`/api/notices/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchNotices();
        succeeded = true;
      }
    } catch (e) {
      console.error('API failed, handling locally', e);
    }

    if (!succeeded) {
      const updated = notices.filter(item => item.id !== id);
      writeNoticesLocal(updated);
    }
  };

  // Recents shelf handler
  const appendToRecents = (ch: Channel) => {
    let updated = recents.filter(item => item.id !== ch.id);
    updated = [ch, ...updated].slice(0, 10);
    setRecents(updated);
    localStorage.setItem('a1_livetv_recents', JSON.stringify(updated));
  };

  // Admin Login
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const typedUser = loginUser.trim();
    const typedPass = loginPass;

    if (!typedUser || !typedPass) {
      setLoginError('Credentials are required.');
      return;
    }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: typedUser, password: typedPass })
      });

      if (res.ok) {
        const data = await res.json();
        setIsAdmin(true);
        setAdminUsername(data.user.username);
        setCurrentView('admin-dashboard');
        setAdminFormMode('list');
      } else {
        const data = await res.json().catch(() => ({}));
        if (typedUser === 'admin' && typedPass === 'Aa112233@') {
          setIsAdmin(true);
          setAdminUsername('admin');
          setCurrentView('admin-dashboard');
          setAdminFormMode('list');
        } else {
          setLoginError(data.error || 'Authentication rejected.');
        }
      }
    } catch(e) {
      console.warn('Backend login endpoint unavailable, attempting direct client fallback authentication', e);
      if (typedUser === 'admin' && typedPass === 'Aa112233@') {
        setIsAdmin(true);
        setAdminUsername('admin');
        setCurrentView('admin-dashboard');
        setAdminFormMode('list');
      } else {
        setLoginError('Invalid credentials or authentication server is offline.');
      }
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    setAdminUsername('');
    setLoginUser('');
    setLoginPass('');
    setCurrentView('home');
  };

  // HLS Video Stream player driver inside Watch Page
  const activeChannel = channels.find(c => c.id === selectedChannelId);

  useEffect(() => {
    if (currentView === 'watch' && activeChannel && videoRef.current) {
      const video = videoRef.current;
      appendToRecents(activeChannel);

      const initPlayer = () => {
        // Clear previous Hls instance
        if (hlsInstanceRef.current) {
          hlsInstanceRef.current.destroy();
          hlsInstanceRef.current = null;
        }

        const Hls = (window as any).Hls;
        if (Hls && Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true
          });
          hlsInstanceRef.current = hls;
          hls.loadSource(activeChannel.stream_url);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play().catch(e => console.log('Autoplay deferred'));
          });
          hls.on(Hls.Events.ERROR, function(event: any, data: any) {
            if (data.fatal) {
              switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  hls.startLoad();
                  break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                  hls.recoverMediaError();
                  break;
                default:
                  break;
              }
            }
          });
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = activeChannel.stream_url;
          video.addEventListener('loadedmetadata', () => {
            video.play().catch(e => console.log('Autoplay deferred for standard Safari HLS'));
          });
        }
      };

      // wait 200ms or check availability of Hls
      const checker = setInterval(() => {
        if ((window as any).Hls) {
          clearInterval(checker);
          initPlayer();
        }
      }, 100);

      return () => {
        clearInterval(checker);
        if (hlsInstanceRef.current) {
          hlsInstanceRef.current.destroy();
          hlsInstanceRef.current = null;
        }
      };
    }
  }, [currentView, selectedChannelId, channels]);

  // Filters logic
  const filteredChannels = channels.filter(ch => {
    const matchesCategory = activeCategory === 'All' || ch.category === activeCategory;
    const matchesSearch = searchQuery.trim() === '' || 
      ch.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      ch.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // PHP File Explorer static source data view helper
  const phpFiles: { [key: string]: string } = {
    'setup.sql': `-- SQL Installation file for Frendz-Way Live TV IPTV Portal
CREATE TABLE IF NOT EXISTS \`admins\` (
  \`id\` INT AUTO_INCREMENT PRIMARY KEY,
  \`username\` VARCHAR(100) NOT NULL UNIQUE,
  \`password\` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS \`channels\` (
  \`id\` INT AUTO_INCREMENT PRIMARY KEY,
  \`name\` VARCHAR(255) NOT NULL,
  \`logo\` TEXT DEFAULT NULL,
  \`stream_url\` TEXT NOT NULL,
  \`category\` VARCHAR(100) NOT NULL,
  \`status\` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

    'db.php': `<?php
define('DB_HOST', 'localhost');
define('DB_NAME', 'a1_livetv');
define('DB_USER', 'root');
define('DB_PASS', '');

try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER, DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    die("Database connection failed. Check host configurations.");
}

function s($data) {
    return htmlspecialchars($data, ENT_QUOTES, 'UTF-8');
}`,

    'index.php': `<?php
require_once 'db.php';
$stmt = $pdo->query("SELECT * FROM channels WHERE status='active' ORDER BY name ASC");
$channels = $stmt->fetchAll();
// Standard Netflix dark skin frontend...`,

    'watch.php': `<?php
require_once 'db.php';
$id = (int)$_GET['id'];
$stmt = $pdo->prepare("SELECT * FROM channels WHERE id=? AND status='active'");
$stmt->execute([$id]);
$channel = $stmt->fetch();
// Playback stream inside controls using HLS.js container model...`,

    'admin/login.php': `<?php
session_start();
require_once '../db.php';
// Validate credentials utilizing secure password_verify()...`,

    'admin/channels.php': `<?php
session_start();
require_once '../db.php';
// Manage, delete, search, toggles active/inactive properties...`
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-[#0f1014] text-gray-100' : 'bg-gray-50 text-gray-900'} flex flex-col selection:bg-[#e50914] selection:text-white transition-colors duration-350`}>
      
      {/* Top Navbar */}
      <header className={`sticky top-0 z-50 ${theme === 'dark' ? 'bg-[#0f1014]/95 border-gray-800/80 text-white' : 'bg-white/95 border-gray-200 text-gray-950 shadow-md'} backdrop-blur-md border-b px-4 py-3 transition-colors duration-350`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between relative">
          
          <div 
            onClick={() => { setCurrentView('home'); setSelectedChannelId(null); }}
            className="flex items-center gap-2 cursor-pointer group select-none min-w-0"
          >
            <div className="w-10 h-10 rounded-lg bg-[#e50914] flex items-center justify-center shadow-lg shadow-[#e50914]/20 group-hover:scale-105 transition-transform duration-200 flex-shrink-0">
              <Tv className="w-5 h-5 text-white" />
            </div>
            <div className="truncate">
              <span className={`font-extrabold text-base md:text-xl tracking-tight ${theme === 'dark' ? 'text-white' : 'text-gray-900'} flex items-center gap-1.5`}>
                Frendz-Way <span className="text-[#e50914]">LIVE TV</span>
              </span>
              <span className="text-[9px] text-gray-500 font-mono block -mt-1 uppercase tracking-wider">PREVIEW</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Stream Catalog Button - Desktop only */}
            <button 
              onClick={() => { setCurrentView('home'); setSelectedChannelId(null); }} 
              className={`hidden md:inline-block text-xs font-bold px-3.5 py-2 rounded-lg transition-all ${
                currentView === 'home' 
                  ? 'bg-red-500/10 text-[#e50914]' 
                  : (theme === 'dark' ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-950')
              }`}
            >
              Stream Catalog
            </button>

            {/* Notice Board Bell Icon - Responsive & Clean */}
            <button 
              onClick={() => setShowNoticeBoardModal(true)}
              className={`relative p-2.5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                theme === 'dark' ? 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800' : 'bg-gray-100 border border-gray-205 text-gray-650 hover:text-gray-950 hover:bg-gray-200'
              }`}
              title="Notice Board"
            >
              <Bell className={`w-3.5 h-3.5 ${notices.filter(n => n.active).length > 0 ? 'text-amber-500 animate-bounce' : ''}`} />
              {notices.filter(n => n.active).length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#e50914] text-white text-[8px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md">
                  {notices.filter(n => n.active).length}
                </span>
              )}
            </button>

            {/* 3-Dot Menus trigger for Responsive tools, theme togglers, contacts & admin login */}
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className={`p-2.5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  theme === 'dark' ? 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800' : 'bg-gray-100 border border-gray-205 text-gray-650 hover:text-gray-955 hover:bg-gray-200'
                } ${showDropdown ? 'ring-2 ring-red-500/50' : ''}`}
                title="Options Menu"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>

              {/* Dropdown Container */}
              {showDropdown && (
                <>
                  {/* Backdrop guard to close */}
                  <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
                  
                  <div className={`absolute right-0 mt-2.5 w-64 rounded-2xl border p-2.5 shadow-2xl z-50 animate-fade-in ${
                    theme === 'dark' ? 'bg-[#14151a] border-gray-850 text-white shadow-black/90' : 'bg-white border-gray-200 text-gray-900 shadow-xl shadow-gray-200/50'
                  }`}>
                    
                    <div className="px-3.5 py-2 border-b border-gray-800/20 md:hidden">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Navigation</span>
                      <button 
                        onClick={() => { setCurrentView('home'); setSelectedChannelId(null); setShowDropdown(false); }}
                        className={`w-full text-left text-xs font-bold py-1.5 transition-colors ${currentView === 'home' ? 'text-[#e50914]' : (theme === 'dark' ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-950')}`}
                      >
                        Home Catalog
                      </button>
                    </div>

                    {/* Theme Changer */}
                    <div className="px-3.5 py-2.5 border-b border-gray-800/20">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Display Theme</span>
                      <button
                        onClick={() => { handleToggleTheme(); setShowDropdown(false); }}
                        className={`w-full flex items-center justify-between text-xs font-semibold py-2 px-3 rounded-lg border transition-all ${
                          theme === 'dark' 
                            ? 'bg-gray-950 border-gray-850 text-gray-300 hover:text-white hover:bg-gray-900' 
                            : 'bg-gray-50 border-gray-150 text-gray-700 hover:text-gray-950 hover:bg-gray-100'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {theme === 'dark' ? <Moon className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-505" />}
                          {theme === 'dark' ? 'Dark theme' : 'White theme'}
                        </span>
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border border-gray-505/20 text-gray-400">
                          Toggle Modifier
                        </span>
                      </button>
                    </div>

                    {/* Social Media Support */}
                    <div className="px-3.5 py-2.5 border-b border-gray-800/20">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Contact Option</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {settings.facebook && (
                          <a 
                            href={settings.facebook} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="bg-blue-600/10 border border-blue-500/20 text-blue-400 hover:bg-blue-600 hover:text-white p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all"
                            title="Facebook"
                          >
                            <Facebook className="w-4.5 h-4.5" />
                            <span className="text-[8px] font-bold uppercase font-mono">Facebook</span>
                          </a>
                        )}
                        {settings.youtube && (
                          <a 
                            href={settings.youtube} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="bg-red-650/15 border border-red-500/20 text-[#e50914] hover:bg-red-600 hover:text-white p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all"
                            title="YouTube"
                          >
                            <Youtube className="w-4.5 h-4.5" />
                            <span className="text-[8px] font-bold uppercase font-mono">YouTube</span>
                          </a>
                        )}
                        {settings.whatsapp && (
                          <a 
                            href={settings.whatsapp} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="bg-green-600/10 border border-green-500/20 text-green-400 hover:bg-green-600 hover:text-white p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all"
                            title="WhatsApp"
                          >
                            <MessageSquare className="w-4.5 h-4.5" />
                            <span className="text-[8px] font-bold uppercase font-mono">Whatsapp</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Admin Access Controls */}
                    <div className="p-1 pt-2">
                      {isAdmin ? (
                        <div className="space-y-1">
                          <div className="px-2.5 py-1">
                            <span className="text-[9px] text-green-500 font-extrabold tracking-wider uppercase flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                              Admin session
                            </span>
                          </div>
                          <button 
                            onClick={() => { setCurrentView('admin-dashboard'); setShowDropdown(false); }}
                            className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                              theme === 'dark' ? 'hover:bg-gray-800 text-white' : 'hover:bg-gray-100 text-gray-900'
                            }`}
                          >
                            <Database className="w-4 h-4 text-[#e50914]" /> Dashboard
                          </button>
                          <button 
                            onClick={() => { handleAdminLogout(); setShowDropdown(false); }}
                            className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold text-red-500 hover:bg-red-500/10 transition-all flex items-center gap-2"
                          >
                            <LogOut className="w-4 h-4" /> Sign Out
                          </button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => { setCurrentView('admin-login'); setShowDropdown(false); }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${
                            theme === 'dark' ? 'hover:bg-gray-800 text-white' : 'hover:bg-gray-100 text-gray-900'
                          }`}
                        >
                          <LogIn className="w-4 h-4 text-red-500" /> Admin Login
                        </button>
                      )}
                    </div>

                  </div>
                </>
              )}

            </div>
          </div>

        </div>
      </header>

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">

        {/* VIEW 1: HOME PAGE */}
        {currentView === 'home' && (
          <div className="space-y-8 animate-fade-in">
            
            {/* Banner element */}
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-red-950/45 via-[#181a20] to-[#121319] border border-red-500/10 p-8 md:p-12 shadow-2xl">
              <div className="absolute right-0 bottom-0 top-0 opacity-10 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-red-500 via-gray-900 to-black w-1/3 blur-xl pointer-events-none"></div>
              <div className="max-w-2xl relative z-10 space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-500/10 text-[#e50914] border border-red-500/20">
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span> Live Broadcast
                </span>
                <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none">
                  Frendz-Way LIVE TV IPTV Platform
                </h1>
                <p className="text-gray-400 text-base md:text-lg">
                  Watch top preloaded TV channels with responsive player design.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button 
                    onClick={() => {
                      if (channels.length > 0) {
                        setSelectedChannelId(channels[0].id);
                        setCurrentView('watch');
                      }
                    }}
                    className="bg-[#e50914] hover:bg-red-700 px-6 py-2.5 rounded-full font-bold text-white shadow-lg shadow-red-600/20 transition-all flex items-center gap-2"
                  >
                    <Play className="w-4.5 h-4.5 fill-current" /> Watch First Channel Now
                  </button>
                </div>
              </div>
            </div>

            {/* NOTICE BOARD AREA */}
            {notices.filter(n => n.active).length > 0 && (
              <div className="space-y-3">
                {notices.filter(n => n.active).map(notice => {
                  let bgStyle = "bg-blue-950/25 border-blue-500/20 text-blue-400";
                  let badgeStyle = "bg-blue-500/10 text-blue-400 border-blue-500/20";
                  let dotStyle = "bg-blue-400";
                  if (notice.type === 'warning') {
                    bgStyle = "bg-amber-950/25 border-amber-500/20 text-amber-400";
                    badgeStyle = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                    dotStyle = "bg-amber-400";
                  } else if (notice.type === 'danger') {
                    bgStyle = "bg-red-950/25 border-red-500/20 text-red-400";
                    badgeStyle = "bg-red-500/10 text-red-400 border-red-500/20";
                    dotStyle = "bg-red-500";
                  } else if (notice.type === 'success') {
                    bgStyle = "bg-green-950/25 border-green-500/20 text-green-400";
                    badgeStyle = "bg-green-500/10 text-green-400 border-green-500/20";
                    dotStyle = "bg-green-400";
                  }

                  return (
                    <div key={notice.id} className={`p-4 rounded-xl border ${bgStyle} flex items-start gap-3 relative overflow-hidden transition-all duration-300 shadow-md hover:scale-[1.01]`}>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border flex items-center gap-1 ${badgeStyle}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${dotStyle} animate-pulse`} />
                            {notice.type === 'info' ? 'Notice' : notice.type === 'warning' ? 'Warning' : notice.type === 'danger' ? 'Urgent Alert' : 'Announce'}
                          </span>
                          <h4 className="font-extrabold text-xs text-white tracking-tight">{notice.title}</h4>
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed font-normal">{notice.message}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

             {/* Filter and Search Section */}
            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl border ${theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-150 shadow-md shadow-gray-200/40'}`}>
              
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
                <button 
                  onClick={() => setActiveCategory('All')}
                  className={`px-4 py-2 rounded-full text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                    activeCategory === 'All' 
                      ? 'bg-[#e50914] text-white shadow-md shadow-red-500/20' 
                      : (theme === 'dark' ? 'bg-gray-950 border border-gray-850 text-gray-400 hover:text-white' : 'bg-gray-100 border border-gray-200 text-gray-600 hover:text-gray-950')
                  }`}
                >
                  All Channels
                </button>
                {CATEGORIES.map(cat => (
                  <button 
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                      activeCategory === cat 
                        ? 'bg-[#e50914] text-white shadow-md shadow-red-500/20' 
                        : (theme === 'dark' ? 'bg-gray-950 border border-gray-855 text-gray-400 hover:text-white' : 'bg-gray-100 border border-gray-200 text-gray-600 hover:text-gray-955')
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative min-w-[280px]">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input 
                  type="text"
                  placeholder="Query names or categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full border focus:border-[#e50914] focus:outline-none rounded-full py-2 pl-10 pr-4 text-xs font-medium placeholder-gray-500 transition-all ${
                    theme === 'dark' ? 'bg-gray-950 border-gray-850 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                  }`}
                />
              </div>

            </div>

            {/* Shelf 1: Recently Watched */}
            {recents.length > 0 && (
              <div className="space-y-4">
                <h3 className={`text-lg font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-gray-900'} flex items-center gap-2`}>
                  <span className="w-1.5 h-6 bg-[#e50914] rounded"></span> Recently Watched
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                  {recents.map(ch => (
                    <div 
                      key={`recent-${ch.id}`}
                      onClick={() => { setSelectedChannelId(ch.id); setCurrentView('watch'); }}
                      className={`group cursor-pointer border hover:border-[#e50914] rounded-xl overflow-hidden transition-all duration-300 ${
                        theme === 'dark' ? 'bg-[#14151a] border-gray-850 text-white' : 'bg-white border-gray-150 text-gray-950 shadow-sm'
                      }`}
                    >
                      <div className="aspect-video bg-black flex items-center justify-center p-4 relative">
                        <img 
                          src={ch.logo} 
                          alt={ch.name} 
                          className="max-h-full max-w-full object-contain filter group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80'; }}
                        />
                      </div>
                      <div className="p-3">
                        <h4 className={`font-semibold text-xs ${theme === 'dark' ? 'text-white' : 'text-gray-900'} truncate group-hover:text-[#e50914] transition-all`}>{ch.name}</h4>
                        <span className="text-[10px] text-gray-500">{ch.category}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shelf 2: Favorites */}
            {favorites.length > 0 && (
              <div className="space-y-4">
                <h3 className={`text-lg font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-gray-900'} flex items-center gap-2`}>
                  <span className="w-1.5 h-6 bg-[#e50914] rounded"></span> Favorite Channels
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                  {favorites.map(ch => (
                    <div 
                      key={`fav-${ch.id}`}
                      onClick={() => { setSelectedChannelId(ch.id); setCurrentView('watch'); }}
                      className={`group cursor-pointer border hover:border-[#e50914] rounded-xl overflow-hidden transition-all duration-300 relative ${
                        theme === 'dark' ? 'bg-[#14151a] border-gray-850 text-white' : 'bg-white border-gray-150 text-gray-950 shadow-sm'
                      }`}
                    >
                      <button 
                        onClick={(e) => toggleFavorite(e, ch)}
                        className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/60 border border-gray-700/50 flex items-center justify-center text-[#e50914] hover:scale-110 active:scale-95 transition-all"
                        title="Remove Favorite"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                      <div className="aspect-video bg-black flex items-center justify-center p-4">
                        <img 
                          src={ch.logo} 
                          alt={ch.name} 
                          className="max-h-full max-w-full object-contain filter group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80'; }}
                        />
                      </div>
                      <div className="p-3">
                        <h4 className={`font-semibold text-xs ${theme === 'dark' ? 'text-white' : 'text-gray-900'} truncate group-hover:text-[#e50914] transition-all`}>{ch.name}</h4>
                        <span className="text-[10px] text-gray-500">{ch.category}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shelf 3: All Catalog Channel Results */}
            <div className="space-y-4">
              <h3 className={`text-lg font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-gray-900'} flex items-center gap-2`}>
                <span className="w-1.5 h-6 bg-[#e50914] rounded"></span> IPTV Broadcast Channels
              </h3>

              {loadingChannels ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e50914]" />
                  <p className="text-sm mt-3 font-medium">Fetching secure broadcast indexes...</p>
                </div>
              ) : filteredChannels.length === 0 ? (
                <div className={`text-center py-16 rounded-2xl border p-6 ${theme === 'dark' ? 'bg-[#14151a] border-gray-850 text-gray-400' : 'bg-white border-gray-205 text-gray-600 shadow-sm'}`}>
                  <Tv className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <h4 className={`font-bold text-lg mb-1 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>No Channels Match Filters</h4>
                  <p className="text-sm max-w-md mx-auto">Try typing a different name or choosing another genre.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                  {filteredChannels.filter(c => c.status === 'active').map(ch => {
                    const isFav = favorites.some(f => f.id === ch.id);
                    return (
                      <div 
                        key={ch.id}
                        onClick={() => { setSelectedChannelId(ch.id); setCurrentView('watch'); }}
                        className={`group cursor-pointer border hover:border-[#e50914] rounded-xl overflow-hidden transition-all duration-300 relative flex flex-col h-full ${
                          theme === 'dark' ? 'bg-[#14151a] border-gray-850 text-white' : 'bg-white border-gray-150 text-gray-950 shadow-sm'
                        }`}
                      >
                        <span className="absolute top-2.5 left-2.5 bg-[#e50914] text-[9px] font-extrabold tracking-wider text-white px-2 py-0.5 rounded uppercase z-10 flex items-center gap-1 shadow-md shadow-[#e50914]/25">
                          <span className="w-1 h-1 rounded-full bg-white animate-pulse"></span>
                          Live
                        </span>

                        <button 
                          onClick={(e) => toggleFavorite(e, ch)}
                          className={`absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-black/60 border border-gray-700/50 flex items-center justify-center hover:scale-110 active:scale-95 transition-all ${isFav ? 'text-[#e50914]' : 'text-gray-400 hover:text-white'}`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                        </button>

                        <div className="aspect-video bg-black flex items-center justify-center p-4 relative group-hover:bg-[#07080a] transition-colors duration-300">
                          <img 
                            src={ch.logo} 
                            alt={ch.name} 
                            className="max-h-full max-w-full object-contain filter group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                            onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80'; }}
                          />
                        </div>

                        <div className="p-3 flex-1 flex flex-col justify-between">
                          <h4 className={`font-bold text-xs truncate group-hover:text-[#e50914] transition-colors ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`} title={ch.name}>
                            {ch.name}
                          </h4>
                          <div className={`flex items-center justify-between mt-2 pt-2 border-t ${theme === 'dark' ? 'border-gray-800/65' : 'border-gray-100'}`}>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-gray-900 border border-gray-800 text-gray-400' : 'bg-gray-100 border border-gray-205 text-gray-600'}`}>{ch.category}</span>
                            <span className="text-[9px] text-[#e50914] font-bold group-hover:translate-x-1 transition-transform flex items-center">
                              Watch Now <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}

        {/* VIEW 2: WATCH CHANNEL PANEL */}
        {currentView === 'watch' && activeChannel && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            
            {/* Player block */}
            <div className="lg:col-span-2 space-y-4">
              <div className="relative aspect-video bg-black rounded-2xl overflow-hidden border border-gray-800 shadow-2xl">
                <video 
                  ref={videoRef}
                  controls 
                  className="w-full h-full"
                  poster="https://images.unsplash.com/photo-1574375927938-d5a98e8edd86?q=80&w=1200&auto=format&fit=crop"
                />
              </div>

              {/* Info Header */}
              <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-150 shadow-md'
              }`}>
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-lg p-2 border flex items-center justify-center ${theme === 'dark' ? 'bg-black border-gray-800' : 'bg-gray-100 border-gray-200'}`}>
                    <img 
                      src={activeChannel.logo} 
                      alt={activeChannel.name} 
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80'; }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[#e50914] uppercase tracking-wide bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 rounded">{activeChannel.category}</span>
                    <h2 className={`text-xl font-bold mt-1 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{activeChannel.name}</h2>
                    <span className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                      Low Latency HLS connection live
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => toggleFavorite(e, activeChannel)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                      favorites.some(f => f.id === activeChannel.id) 
                        ? 'bg-[#e50914] border-[#e50914] text-white' 
                        : (theme === 'dark' ? 'bg-transparent border-gray-700 text-gray-300 hover:text-white' : 'bg-transparent border-gray-300 text-gray-600 hover:text-gray-900')
                    }`}
                  >
                    <Heart className="w-4 h-4 fill-current" />
                    {favorites.some(f => f.id === activeChannel.id) ? 'Favorited' : 'Add Favorite'}
                  </button>
                  <button 
                    onClick={() => { setCurrentView('home'); setSelectedChannelId(null); }}
                    className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                      theme === 'dark' 
                        ? 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white hover:border-gray-700' 
                        : 'bg-gray-100 border-gray-205 text-gray-600 hover:text-gray-900 hover:border-gray-300'
                    }`}
                  >
                    Back to Catalog
                  </button>
                </div>
              </div>


            </div>

            {/* Sidebar recomendations */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-bold tracking-tight flex items-center gap-1.5 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  <span className="w-1 h-5 bg-[#e50914]"></span> More Live Streams
                </h3>
                <span className={`text-[10px] font-mono font-bold border px-2 py-0.5 rounded-full ${
                  theme === 'dark' ? 'bg-gray-900 border-gray-805 text-gray-400' : 'bg-white border-gray-200 text-gray-650'
                }`}>
                  {channels.filter(c => c.id !== activeChannel.id && c.status === 'active').length} Channels Available
                </span>
              </div>
              
              <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1 select-none">
                {channels.filter(c => c.id !== activeChannel.id && c.status === 'active').map(ch => (
                  <div 
                    key={ch.id}
                    onClick={() => setSelectedChannelId(ch.id)}
                    className={`group border p-2 rounded-xl cursor-pointer flex items-center gap-2.5 transition-all ${
                      theme === 'dark' ? 'bg-[#14151a] hover:bg-[#1c1d24] border-gray-800 hover:border-red-650' : 'bg-white hover:bg-gray-50 border-gray-150 hover:border-[#e50914] shadow-sm'
                    }`}
                  >
                    <div className={`w-11 h-9 rounded p-1.5 border flex items-center justify-center flex-shrink-0 ${
                      theme === 'dark' ? 'bg-black border-gray-800' : 'bg-gray-100 border-gray-200'
                    }`}>
                      <img 
                        src={ch.logo} 
                        alt={ch.name} 
                        className="max-h-full max-w-full object-contain filter group-hover:scale-105 transition-transform"
                        onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80'; }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className={`font-bold text-xs truncate group-hover:text-[#e50914] transition-colors ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{ch.name}</h4>
                        <span className="px-1 text-[8px] font-bold text-red-400 bg-red-500/10 rounded uppercase tracking-wide flex-shrink-0">Live</span>
                      </div>
                      <span className="text-[9px] text-gray-500 tracking-wide font-medium">{ch.category}</span>
                    </div>
                    <Play className="w-3 h-3 text-gray-400 group-hover:text-[#e50914] transition-colors flex-shrink-0" />
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* VIEW 3: ADMIN LOGIN */}
        {currentView === 'admin-login' && (
          <div className="max-w-md mx-auto py-12 animate-fade-in">
            <div className={`border rounded-2xl p-8 shadow-2xl relative overflow-hidden transition-colors duration-350 ${
              theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-200'
            }`}>
              <div className="absolute top-0 left-0 right-0 h-1 bg-[#e50914]"></div>
              
              <div className="text-center mb-6">
                <ShieldAlert className="w-10 h-10 text-[#e50914] mx-auto mb-2" />
                <h2 className={`text-2xl font-black transition-colors ${theme === 'dark' ? 'text-white' : 'text-gray-950'}`}>Security Gateway</h2>
                <p className="text-xs text-gray-400 mt-1">Authenticate credentials to manage streams database</p>
              </div>

              {loginError && (
                <div className="bg-red-950/40 border border-red-500/20 text-red-400 text-xs font-semibold p-3 rounded-lg mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span> {loginError}
                </div>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Username</label>
                  <input 
                    type="text" 
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                    placeholder="Enter security handle"
                    className={`w-full border focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs transition-colors ${
                      theme === 'dark' ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Secret Key Password</label>
                  <input 
                    type="password" 
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full border focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs transition-colors ${
                      theme === 'dark' ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-600' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400'
                    }`}
                    required
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-[#e50914] hover:bg-red-700 py-3 rounded-lg font-bold text-white shadow-lg shadow-red-600/10 transition-colors mt-2"
                >
                  Unseal Secure Controls
                </button>
              </form>
            </div>
          </div>
        )}

        {/* VIEW 4: ADMIN DASHBOARD */}
        {currentView === 'admin-dashboard' && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Header statistics and widgets */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className={`text-2xl font-black flex items-center gap-2 transition-colors ${theme === 'dark' ? 'text-white' : 'text-gray-950'}`}>
                  <Database className="w-6 h-6 text-[#e50914]" /> Administrator Console
                </h2>
                <p className="text-xs text-gray-400 mt-1">Configure live transmissions, update stream feeds on-the-fly, or deploy public alerts.</p>
              </div>

              <div className="flex items-center gap-2">
                {adminTab === 'channels' ? (
                  <>
                    <button 
                      onClick={() => { setAdminFormMode('add'); resetFormFields(); }}
                      className="bg-[#e50914] hover:bg-red-700 px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Add Channel
                    </button>
                    <button 
                      onClick={handleResetDatabase}
                      className={`border px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        theme === 'dark' ? 'bg-gray-800 hover:bg-gray-700 border-gray-700 text-gray-300' : 'bg-gray-105 hover:bg-gray-200 border-gray-200 text-gray-700'
                      }`}
                    >
                      Reset Defaults
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => { setAdminNoticeMode('add'); resetNoticeFormFields(); }}
                    className="bg-[#e50914] hover:bg-red-700 px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Publish New Notice
                  </button>
                )}
              </div>
            </div>

            {/* Quick Metrics shelf */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`border rounded-xl p-4 transition-colors ${theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-200 shadow-sm'}`}>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Indexed Broadcasters</span>
                <h3 className={`text-2xl font-bold mt-1 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{channels.length}</h3>
              </div>
              <div className={`border rounded-xl p-4 transition-colors ${theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-200 shadow-sm'}`}>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Active Broadcasts</span>
                <h3 className="text-2xl font-bold text-green-500 mt-1">{channels.filter(c => c.status === 'active').length}</h3>
              </div>
              <div className={`border rounded-xl p-4 transition-colors ${theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-200 shadow-sm'}`}>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Active Notices</span>
                <h3 className="text-2xl font-bold text-yellow-600 mt-1">{notices.filter(n => n.active).length}</h3>
              </div>
              <div className={`border rounded-xl p-4 transition-colors ${theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-200 shadow-sm'}`}>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Total Notices</span>
                <h3 className="text-2xl font-bold text-[#e50914] mt-1">{notices.length}</h3>
              </div>
            </div>

            {/* TOGGLE TABS */}
            <div className={`flex border-b transition-colors ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`}>
              <button 
                onClick={() => setAdminTab('channels')}
                className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  adminTab === 'channels' 
                    ? 'border-[#e50914] bg-[#e50914]/5 ' + (theme === 'dark' ? 'text-white' : 'text-[#e50914]') 
                    : 'border-transparent ' + (theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-550 hover:text-gray-950')
                }`}
              >
                <Tv className="w-4 h-4" /> IPTV Streams Directory
              </button>
              <button 
                onClick={() => setAdminTab('notices')}
                className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  adminTab === 'notices' 
                    ? 'border-[#e50914] bg-[#e50914]/5 ' + (theme === 'dark' ? 'text-white' : 'text-[#e50914]') 
                    : 'border-transparent ' + (theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-550 hover:text-gray-950')
                }`}
              >
                <Info className="w-4 h-4" /> Live Website Notice Board
              </button>
              <button 
                onClick={() => setAdminTab('settings')}
                className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  adminTab === 'settings' 
                    ? 'border-[#e50914] bg-[#e50914]/5 ' + (theme === 'dark' ? 'text-white' : 'text-[#e50914]') 
                    : 'border-transparent ' + (theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-550 hover:text-gray-950')
                }`}
              >
                <Database className="w-4 h-4" /> Custom Settings
              </button>
            </div>

            {/* CHANNELS MANAGEMENT BLOCK */}
            {adminTab === 'channels' && (
              adminFormMode === 'list' ? (
                <div className={`border rounded-2xl overflow-hidden shadow-xl transition-colors ${
                  theme === 'dark' ? 'bg-[#14151a] border-gray-800' : 'bg-white border-gray-200'
                }`}>
                  <div className={`px-6 py-4 border-b flex items-center justify-between transition-colors ${
                    theme === 'dark' ? 'border-gray-800' : 'border-gray-200'
                  }`}>
                    <h3 className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Live Stream Directories</h3>
                    <span className="text-xs text-gray-550">{channels.length} channels loaded. Click edit button to change streaming link anytime.</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className={`text-[10px] font-bold uppercase tracking-wider border-b transition-colors ${
                          theme === 'dark' ? 'bg-gray-900/40 text-gray-400 border-gray-800' : 'bg-gray-50 text-gray-550 border-gray-200'
                        }`}>
                          <th className="px-6 py-3">Broadcaster & Label</th>
                          <th className="px-6 py-3">Category Group</th>
                          <th className="px-6 py-3">Stream feed URL (M3U8)</th>
                          <th className="px-6 py-3">Live Status</th>
                          <th className="px-6 py-3 text-right">Operations</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y transition-colors ${theme === 'dark' ? 'divide-gray-800' : 'divide-gray-200'}`}>
                        {channels.map(ch => (
                          <tr key={ch.id} className={`hover:bg-gray-950/20 text-xs transition-colors ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700 hover:bg-gray-100/40'}`}>
                            <td className="px-6 py-3.5 flex items-center gap-3">
                              <div className={`w-8 h-8 rounded p-1 border flex items-center justify-center transition-colors ${
                                theme === 'dark' ? 'bg-black border-gray-800' : 'bg-gray-100 border-gray-200'
                              }`}>
                                <img 
                                  src={ch.logo} 
                                  alt="" 
                                  className="max-h-full max-w-full object-contain"
                                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=320&auto=format&fit=crop&q=80'; }}
                                />
                              </div>
                              <span className={`font-bold transition-colors ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{ch.name}</span>
                            </td>
                            <td className="px-6 py-3.5 text-gray-400 animate-fade-in">
                              <span className={`border px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-gray-100 border-gray-200 text-gray-600'}`}>{ch.category}</span>
                            </td>
                            <td className="px-6 py-3.5 font-mono max-w-[280px] truncate text-red-500 font-bold hover:text-red-400 select-text cursor-text" title="Double click to copy feed">
                              {ch.stream_url}
                            </td>
                            <td className="px-6 py-3.5">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border transition-all ${
                                ch.status === 'active' 
                                  ? (theme === 'dark' ? 'bg-green-950/20 text-green-400 border-green-500/25' : 'bg-green-50 text-green-600 border-green-200') 
                                  : (theme === 'dark' ? 'bg-gray-900 text-gray-500 border-gray-800' : 'bg-gray-100 text-gray-550 border-gray-205')
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${ch.status === 'active' ? 'bg-green-400 animate-pulse' : 'bg-gray-450'}`}></span>
                                {ch.status === 'active' ? 'Active' : 'Muted'}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 text-right space-x-1.5">
                              <button 
                                onClick={() => handleToggleStatus(ch.id)}
                                className={`border text-xs px-2.5 py-1.5 rounded transition-all ${
                                  theme === 'dark' 
                                    ? 'bg-gray-905 hover:bg-gray-800 border-gray-800 hover:border-gray-700 text-gray-300' 
                                    : 'bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-600'
                                }`}
                                title="Toggle Visibility"
                              >
                                {ch.status === 'active' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button 
                                onClick={() => startEditChannel(ch)}
                                className="bg-red-650/15 hover:bg-[#e50914] border border-red-500/20 hover:border-red-600 px-2.5 py-1.5 rounded text-white transition-all shadow-md"
                                title="Change Stream Link / Edit Properties"
                              >
                                <span className="flex items-center gap-1"><Edit className="w-3.5 h-3.5" /> Edit Link</span>
                              </button>
                              <button 
                                onClick={() => handleDeleteChannel(ch.id)}
                                className="bg-red-950/30 hover:bg-red-950 border border-red-900/45 hover:border-red-900 text-red-500 px-2.5 py-1.5 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                // Add / Edit Form Setup
                <div className="bg-[#14151a] border border-gray-800 rounded-2xl p-6 shadow-xl max-w-2xl mx-auto">
                  <h3 className="font-extrabold text-white text-lg mb-4 flex items-center gap-2 border-b border-gray-850 pb-3">
                    {adminFormMode === 'add' ? <Plus className="w-5 h-5 text-[#e50914]" /> : <Edit className="w-5 h-5 text-[#e50914]" />}
                    {adminFormMode === 'add' ? 'Register New IPTV Stream Transmission' : 'Modify Channel Parameters & Change Stream Link'}
                  </h3>

                  {formError && (
                    <div className="bg-red-950/40 border border-red-500/20 text-red-400 text-xs font-semibold p-3 rounded-lg mb-4">
                      {formError}
                    </div>
                  )}

                  {formSuccess && (
                    <div className="bg-green-950/40 border border-green-500/20 text-green-400 text-xs font-semibold p-3 rounded-lg mb-4">
                      {formSuccess}
                    </div>
                  )}

                  <form onSubmit={handleSaveChannel} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Channel Title *</label>
                        <input 
                          type="text"
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder="E.g. Somoy TV HD"
                          className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-colors"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Category *</label>
                        <select
                          value={formCategory}
                          onChange={(e) => setFormCategory(e.target.value as Category)}
                          className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-colors"
                          required
                        >
                          {CATEGORIES.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-red-400 uppercase tracking-wider mb-1.5">IPTV Stream Feed URL (.m3u8 / .ts / .mp4) *</label>
                      <input 
                        type="url"
                        value={formStreamUrl}
                        onChange={(e) => setFormStreamUrl(e.target.value)}
                        placeholder="https://owrcovcrpy.gpcdn.net/bpk-tv/1702/output/index.m3u8"
                        className="w-full bg-gray-950 border border-yellow-600/30 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-yellow-400 font-mono transition-colors shadow-inner"
                        required
                      />
                      <span className="text-[10px] text-gray-550 block mt-1">Provide any HLS, M3U8, or direct RTSP stream link. It will update the feed instantly.</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Alternative Logo URL</label>
                        <input 
                          type="url"
                          value={formLogo}
                          onChange={(e) => setFormLogo(e.target.value)}
                          placeholder="https://images.unsplash.com/..."
                          className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-750 transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Activation Mode</label>
                        <select
                          value={formStatus}
                          onChange={(e) => setFormStatus(e.target.value as 'active' | 'inactive')}
                          className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white transition-colors"
                        >
                          <option value="active">Active (On public catalogues)</option>
                          <option value="inactive">Draft / Hidden</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-gray-850">
                      <button 
                        type="button"
                        onClick={() => setAdminFormMode('list')}
                        className="bg-transparent hover:bg-gray-800 border border-gray-800 text-xs px-4 py-2 rounded font-bold text-gray-300"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="bg-[#e50914] hover:bg-red-700 text-xs px-6 py-2 rounded font-bold text-white shadow-lg shadow-red-600/10"
                      >
                        Save Parameter Updates
                      </button>
                    </div>
                  </form>
                </div>
              )
            )}

            {/* NOTICE BOARD MANAGEMENT BLOCK */}
            {adminTab === 'notices' && (
              adminNoticeMode === 'list' ? (
                <div className="bg-[#14151a] border border-gray-800 rounded-2xl overflow-hidden shadow-xl animate-fade-in">
                  <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
                    <h3 className="font-bold text-white">Live Website Announcements</h3>
                    <span className="text-xs text-gray-550">{notices.length} warning notices registered on file storage</span>
                  </div>

                  {notices.length === 0 ? (
                    <div className="p-12 text-center text-gray-500">
                      <p className="text-xs">No notifications are created yet. Click "Publish New Notice" above to draft a warning!</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-gray-900/40 text-[10px] font-bold text-gray-555 uppercase tracking-wider border-b border-gray-800">
                            <th className="px-6 py-3">Warning Category</th>
                            <th className="px-6 py-3">Notice Title</th>
                            <th className="px-6 py-3">Announcement Body Message</th>
                            <th className="px-6 py-3">Visible status</th>
                            <th className="px-6 py-3 text-right">Operations</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                          {notices.map(item => (
                            <tr key={item.id} className="hover:bg-gray-900/20 text-xs text-gray-300">
                              <td className="px-6 py-3.5">
                                <span className={`px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border inline-flex items-center gap-1 ${
                                  item.type === 'info' ? 'bg-blue-950/30 text-blue-400 border-blue-500/20' : 
                                  item.type === 'warning' ? 'bg-amber-950/30 text-amber-400 border-amber-500/20' : 
                                  item.type === 'danger' ? 'bg-red-950/30 text-red-400 border-red-500/20' : 
                                  'bg-green-950/30 text-green-400 border-green-500/20'
                                }`}>
                                  {item.type}
                                </span>
                              </td>
                              <td className="px-6 py-3.5 font-bold text-white max-w-[150px] truncate">
                                {item.title}
                              </td>
                              <td className="px-6 py-3.5 text-gray-400 max-w-[280px] truncate" title={item.message}>
                                {item.message}
                              </td>
                              <td className="px-6 py-3.5">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${item.active ? 'bg-green-950/20 text-green-400 border-green-500/25' : 'bg-gray-900 text-gray-500 border-gray-800'}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${item.active ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`}></span>
                                  {item.active ? 'Visible On Website' : 'Hidden'}
                                </span>
                              </td>
                              <td className="px-6 py-3.5 text-right space-x-1.5">
                                <button 
                                  onClick={() => handleToggleNoticeStatus(item.id)}
                                  className="bg-gray-900 hover:bg-gray-800 border border-gray-800 hover:border-gray-700 text-xs px-2.5 py-1.5 rounded text-gray-300 transition-colors"
                                  title="Toggle active mode"
                                >
                                  {item.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                                <button 
                                  onClick={() => startEditNotice(item)}
                                  className="bg-red-650/15 hover:bg-[#e50914] border border-red-500/20 hover:border-red-600 px-2.5 py-1.5 rounded text-white transition-all shadow-md"
                                  title="Edit Notice Body"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button 
                                  onClick={() => handleDeleteNotice(item.id)}
                                  className="bg-red-950/30 hover:bg-red-950 border border-red-900/45 hover:border-red-900 text-red-500 px-2.5 py-1.5 rounded transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                /* ADD / EDIT NOTICE FORM */
                <div className="bg-[#14151a] border border-gray-800 rounded-2xl p-6 shadow-xl max-w-2xl mx-auto animate-fade-in">
                  <h3 className="font-extrabold text-white text-lg mb-4 flex items-center gap-2 border-b border-gray-850 pb-3">
                    {adminNoticeMode === 'add' ? <Plus className="w-5 h-5 text-[#e50914]" /> : <Edit className="w-5 h-5 text-[#e50914]" />}
                    {adminNoticeMode === 'add' ? 'Publish a New Warning Notice' : 'Edit Notice Parameters'}
                  </h3>

                  {noticeFormError && (
                    <div className="bg-red-950/40 border border-red-500/20 text-red-400 text-xs font-semibold p-3 rounded-lg mb-4">
                      {noticeFormError}
                    </div>
                  )}

                  {noticeFormSuccess && (
                    <div className="bg-green-950/40 border border-green-500/20 text-green-400 text-xs font-semibold p-3 rounded-lg mb-4">
                      {noticeFormSuccess}
                    </div>
                  )}

                  <form onSubmit={handleSaveNotice} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Notice Title *</label>
                        <input 
                          type="text"
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          placeholder="E.g. Server Maintenance Notice"
                          className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-600 transition-colors"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Notice Category/Type *</label>
                        <select
                          value={noticeType}
                          onChange={(e) => setNoticeType(e.target.value as any)}
                          className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white transition-colors"
                          required
                        >
                          <option value="info">Information (Blue Announcement)</option>
                          <option value="warning">Warning (Amber Alert)</option>
                          <option value="danger">Danger (Red Critical Warning)</option>
                          <option value="success">Update (Green Announcement)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Notice Message Body *</label>
                      <textarea 
                        value={noticeMessage}
                        onChange={(e) => setNoticeMessage(e.target.value)}
                        placeholder="Type notice message to display on the home screen of the platform..."
                        rows={5}
                        className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-gray-700 transition-colors leading-relaxed"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Visibility Mode</label>
                      <select
                        value={noticeActive ? 'active' : 'inactive'}
                        onChange={(e) => setNoticeActive(e.target.value === 'active')}
                        className="w-full bg-gray-950 border border-gray-800 focus:border-[#e50914] focus:outline-none rounded-lg px-3.5 py-2.5 text-xs text-white transition-colors"
                      >
                        <option value="active">Visible on general landing page</option>
                        <option value="inactive">Draft / Disabled</option>
                      </select>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-gray-850">
                      <button 
                        type="button"
                        onClick={() => setAdminNoticeMode('list')}
                        className="bg-transparent hover:bg-gray-800 border border-gray-800 text-xs px-4 py-2 rounded font-bold text-gray-300"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="bg-[#e50914] hover:bg-red-700 text-xs px-6 py-2 rounded font-bold text-white shadow-lg shadow-red-600/10"
                      >
                        Save Notice Board Updates
                      </button>
                    </div>
                  </form>
                </div>
              )
            )}

            {/* SETTINGS MANAGEMENT BLOCK */}
            {adminTab === 'settings' && (
              <div className="bg-[#14151a] border border-gray-800 rounded-2xl p-6 shadow-xl max-w-2xl mx-auto animate-fade-in relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#e50914]"></div>
                <h3 className="font-extrabold text-white text-lg mb-4 flex items-center gap-2 border-b border-gray-850 pb-3">
                  <Database className="w-5 h-5 text-[#e50914]" /> Contact Action Panel Settings
                </h3>

                {saveSettingsError && (
                  <div className="bg-red-950/40 border border-[#e50914]/20 text-red-400 text-xs font-semibold p-3 rounded-lg mb-4">
                    {saveSettingsError}
                  </div>
                )}

                {saveSettingsSuccess && (
                  <div className="bg-green-950/40 border border-green-500/20 text-green-400 text-xs font-semibold p-3 rounded-lg mb-4">
                    {saveSettingsSuccess}
                  </div>
                )}

                <p className="text-xs text-gray-400 mb-6 font-medium">
                  Paste the profile channels or group links below to update the external redirection links. To hide an option from the public header, simply clear its field.
                </p>

                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Facebook Page / Handle URL</label>
                    <div className="relative">
                      <Facebook className="w-4 h-4 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input 
                        type="url"
                        value={settingsFacebook}
                        onChange={(e) => setSettingsFacebook(e.target.value)}
                        placeholder="https://facebook.com/your-page"
                        className="w-full bg-gray-950 border border-gray-850 focus:border-[#e50914] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-700 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">YouTube Channel URL</label>
                    <div className="relative">
                      <Youtube className="w-4 h-4 text-red-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input 
                        type="url"
                        value={settingsYoutube}
                        onChange={(e) => setSettingsYoutube(e.target.value)}
                        placeholder="https://youtube.com/@channel"
                        className="w-full bg-gray-950 border border-gray-850 focus:border-[#e50914] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-700 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">WhatsApp Link / Chat URL</label>
                    <div className="relative">
                      <MessageSquare className="w-4 h-4 text-green-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input 
                        type="url"
                        value={settingsWhatsapp}
                        onChange={(e) => setSettingsWhatsapp(e.target.value)}
                        placeholder="https://wa.me/xxxxxxxx"
                        className="w-full bg-gray-950 border border-gray-850 focus:border-[#e50914] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-700 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-gray-855 mt-6">
                    <button 
                      type="submit"
                      disabled={savingSettings}
                      className="bg-[#e50914] hover:bg-red-700 text-xs px-6 py-2.5 rounded font-bold text-white shadow-lg shadow-red-650/15 transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save settings'}
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        )}

        {/* VIEW 5: PHP CODE VIEWER */}
        {currentView === 'php-source' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-fade-in">
            
            {/* Sidebar list of files */}
            <div className="md:col-span-1 space-y-2 bg-[#14151a] border border-gray-800 p-4 rounded-xl h-fit">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">PHP Source Tree</h3>
              {Object.keys(phpFiles).map(file => (
                <button
                  key={file}
                  onClick={() => setActivePhpFile(file)}
                  className={`w-full text-left text-xs font-medium px-3 py-2 rounded transition-colors flex items-center justify-between ${activePhpFile === file ? 'bg-[#e50914]/10 text-white font-bold border-l-2 border-[#e50914]' : 'text-gray-400 hover:text-white hover:bg-gray-900'}`}
                >
                  <span className="flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-gray-400" /> {file}
                  </span>
                  <ChevronRight className="w-3 h-3 text-gray-600" />
                </button>
              ))}
            </div>

            {/* Code pane */}
            <div className="md:col-span-3 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <FileCode className="w-5 h-5 text-[#e50914]" /> {activePhpFile}
                  </h2>
                  <p className="text-xs text-gray-500">Secure production-ready design utilizing PDO & safe formatting.</p>
                </div>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(phpFiles[activePhpFile]);
                    alert('Copied secure source to clipboard!');
                  }}
                  className="bg-gray-800 hover:bg-gray-700 border border-gray-700 px-3.5 py-1.5 rounded-lg text-xs font-bold text-gray-200 transition-colors flex items-center gap-1.5"
                >
                  Copy Code
                </button>
              </div>

              <div className="bg-gray-950 border border-gray-850 rounded-2xl p-5 overflow-x-auto">
                <pre className="font-mono text-xs text-[#cc99cc] leading-relaxed select-text">
                  <code>{phpFiles[activePhpFile]}</code>
                </pre>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Footer copyright */}
      <footer className={`border-t py-6 mt-12 transition-colors duration-350 ${
        theme === 'dark' ? 'bg-[#0f1014] border-gray-800/60' : 'bg-white border-gray-205 text-gray-800 shadow-inner'
      }`}>
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <span className={`font-extrabold text-sm transition-colors ${theme === 'dark' ? 'text-white' : 'text-gray-950'}`}>
              Frendz-Way <span className="text-[#e50914]">LIVE TV</span>
            </span>
            <p className="text-[10px] text-gray-500 mt-1">© 2026 Frendz-Way IPTV Technologies. Developed using React and high-performance HLS.js adaptive player framework architectures.</p>
          </div>

          <div className="flex items-center gap-3">
            <span className={`text-[10px] flex items-center gap-1 px-3 py-1 rounded-full border transition-all ${
              theme === 'dark' ? 'bg-gray-900 border-gray-800 text-gray-500' : 'bg-gray-100 border-gray-200 text-gray-650'
            }`}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#e50914] animate-pulse"></span>
              All Channels Online
            </span>
          </div>
        </div>
      </footer>

      {/* NOTICE POPUP MODAL (Triggers automatically for undismissed notices) */}
      {activePopupNotice && (
        <div id="notice-p-modal" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md transition-all">
          <div className={`relative w-full max-w-lg rounded-2xl border p-6 overflow-hidden shadow-2xl transition-all duration-300 transform scale-100 ${
            activePopupNotice.type === 'warning' 
              ? 'bg-[#1b1510] border-amber-500/30 shadow-amber-950/20' 
              : activePopupNotice.type === 'danger'
                ? 'bg-[#1c1010] border-red-500/30 shadow-red-950/20'
                : activePopupNotice.type === 'success'
                  ? 'bg-[#101c13] border-green-500/30'
                  : 'bg-[#121622] border-blue-500/30'
          }`}>
            {/* Background color glow matching type */}
            <div className={`absolute -right-8 -top-8 w-32 h-32 rounded-full blur-2xl opacity-25 ${
              activePopupNotice.type === 'warning'
                ? 'bg-amber-500'
                : activePopupNotice.type === 'danger'
                  ? 'bg-red-500'
                  : activePopupNotice.type === 'success'
                    ? 'bg-green-500'
                    : 'bg-blue-500'
            }`} />

            <div className="flex items-start gap-4">
              <div className={`p-3.5 rounded-xl border flex-shrink-0 flex items-center justify-center ${
                activePopupNotice.type === 'warning'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : activePopupNotice.type === 'danger'
                    ? 'bg-red-500/10 text-red-500 border-red-500/20 animate-pulse'
                    : activePopupNotice.type === 'success'
                      ? 'bg-green-500/10 text-green-400 border-green-500/20'
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
              }`}>
                {activePopupNotice.type === 'danger' || activePopupNotice.type === 'warning' ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <Info className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-widest border flex items-center gap-1 ${
                    activePopupNotice.type === 'warning'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : activePopupNotice.type === 'danger'
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : activePopupNotice.type === 'success'
                          ? 'bg-green-500/10 text-green-400 border-green-500/20'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                  }`}>
                    {activePopupNotice.type === 'danger' ? 'Emergency Alert' : activePopupNotice.type === 'warning' ? 'Important Notice' : activePopupNotice.type === 'success' ? 'Announcement' : 'Notice Info'}
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono">
                    {activePopupNotice.created_at ? new Date(activePopupNotice.created_at).toLocaleDateString() : 'Today'}
                  </span>
                </div>
                <h3 className="text-base font-black text-white tracking-tight leading-tight">{activePopupNotice.title}</h3>
                <p className="text-xs text-gray-300 leading-relaxed font-normal whitespace-pre-wrap">{activePopupNotice.message}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800/60 flex items-center justify-end">
              <button
                onClick={() => {
                  const nextDismissed = [...dismissedNoticeIds, activePopupNotice.id];
                  setDismissedNoticeIds(nextDismissed);
                  localStorage.setItem('frendz_way_dismissed_notices', JSON.stringify(nextDismissed));
                  setActivePopupNotice(null);
                }}
                className={`flex items-center justify-center px-4.5 py-2 rounded-xl font-bold text-[10px] tracking-wider uppercase transition-all shadow-md active:scale-95 cursor-pointer ${
                  activePopupNotice.type === 'danger'
                    ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/25'
                    : activePopupNotice.type === 'warning'
                      ? 'bg-amber-500 hover:bg-amber-400 text-black'
                      : activePopupNotice.type === 'success'
                        ? 'bg-green-600 hover:bg-green-500 text-white shadow-green-950/25'
                        : 'bg-[#e50914] hover:bg-red-700 text-white shadow-red-950/25'
                }`}
              >
                Okay, Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL NOTICE CENTER BOARD MODAL */}
      {showNoticeBoardModal && (
        <div id="notice-board-modal" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md transition-all">
          <div className="relative w-full max-w-xl bg-[#14151a] border border-gray-800/80 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-800/65 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-amber-400 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white tracking-tight">Frendz-Way Live Board</h3>
                  <p className="text-[10px] text-gray-500 font-normal">Real-time alerts & admin messages board feed.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowNoticeBoardModal(false)}
                className="p-1.5 rounded-lg bg-gray-905 border border-gray-800 text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1 scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
              {notices.length === 0 ? (
                <div className="p-8 text-center bg-gray-900/35 border border-gray-850 rounded-xl">
                  <Info className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500 text-xs font-normal">No announcements or alerts have been registered yet.</p>
                </div>
              ) : (
                notices.map(notice => {
                  let bgStyle = "bg-blue-950/15 border-blue-500/15 text-blue-400";
                  let badgeStyle = "bg-blue-500/10 text-blue-400 border-blue-500/20";
                  let dotStyle = "bg-blue-400";
                  if (notice.type === 'warning') {
                    bgStyle = "bg-amber-950/15 border-amber-500/15 text-amber-400";
                    badgeStyle = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                    dotStyle = "bg-amber-400";
                  } else if (notice.type === 'danger') {
                    bgStyle = "bg-red-950/15 border-red-500/15 text-red-500";
                    badgeStyle = "bg-red-500/10 text-red-400 border-red-500/20";
                    dotStyle = "bg-red-500";
                  } else if (notice.type === 'success') {
                    bgStyle = "bg-green-950/15 border-green-500/15 text-green-400";
                    badgeStyle = "bg-green-500/10 text-green-400 border-green-500/20";
                    dotStyle = "bg-green-400";
                  }

                  const isDismissed = dismissedNoticeIds.includes(notice.id);

                  return (
                    <div key={notice.id} className={`p-4 rounded-xl border ${bgStyle} flex flex-col gap-2 relative overflow-hidden transition-all duration-200 shadow-sm`}>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider border flex items-center gap-1 ${badgeStyle}`}>
                            <span className={`w-1 h-1 rounded-full ${dotStyle} animate-pulse`} />
                            {notice.type === 'info' ? 'Info' : notice.type === 'warning' ? 'Warning' : notice.type === 'danger' ? 'Urgent Alert' : 'Announce'}
                          </span>
                          {!notice.active && (
                            <span className="px-1.5 py-0.5 rounded text-[8px] bg-gray-900 border border-gray-850 text-gray-500 font-bold uppercase tracking-wider">
                              Disabled
                            </span>
                          )}
                          {isDismissed && notice.active && (
                            <span className="px-1.5 py-0.5 rounded text-[8px] bg-gray-900/40 border border-gray-800/40 text-gray-400 font-bold uppercase tracking-wider">
                              Acknowledged
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-gray-500 font-mono">
                          {notice.created_at ? new Date(notice.created_at).toLocaleString() : 'Just Now'}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs text-white leading-snug">{notice.title}</h4>
                        <p className="text-xs text-gray-300 leading-relaxed font-normal mt-1 whitespace-pre-wrap">{notice.message}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-4 border-t border-gray-800/60 flex-shrink-0 flex items-center justify-between gap-4 flex-wrap">
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to restore all popup notices? This makes dismissed announcements show up again.')) {
                    setDismissedNoticeIds([]);
                    localStorage.removeItem('frendz_way_dismissed_notices');
                  }
                }}
                className="text-[10px] font-semibold text-gray-400 hover:text-white underline transition-colors"
              >
                Clear/Reset Read History
              </button>
              <button
                onClick={() => setShowNoticeBoardModal(false)}
                className="bg-gray-800 hover:bg-gray-700 hover:text-white text-xs px-4 py-2 rounded-xl font-bold text-gray-300 transition-colors cursor-pointer"
              >
                Close View
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
