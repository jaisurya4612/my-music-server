import React, { createContext, useState, useEffect, useRef, useCallback, useContext } from 'react';
import { useAuth } from './AuthContext.jsx';

const PlaybackContext = createContext(null);

export const PlaybackProvider = ({ children }) => {
  const { token, user } = useAuth();

  const audioRef = useRef(null);
  if (!audioRef.current) {
    audioRef.current = new Audio();
  }
  const audioContextRef = useRef(null);
  const filtersRef = useRef([]);

  // Use refs to hold latest state for use inside stable event listeners
  const queueRef = useRef([]);
  const queueIndexRef = useRef(-1);
  const repeatRef = useRef('off');
  const shuffleRef = useRef(false);
  const currentSongRef = useRef(null);

  // Player States
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  // Queue & Playback logic
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off');

  // Equalizer states (5 bands: 60Hz, 230Hz, 910Hz, 4kHz, 14kHz)
  const [eqGains, setEqGains] = useState([0, 0, 0, 0, 0]);
  const [eqActive, setEqActive] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState([]);

  // Keep refs in sync with state
  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { queueIndexRef.current = queueIndex; }, [queueIndex]);
  useEffect(() => { repeatRef.current = repeat; }, [repeat]);
  useEffect(() => { shuffleRef.current = shuffle; }, [shuffle]);
  useEffect(() => { currentSongRef.current = currentSong; }, [currentSong]);

  const addToast = useCallback((message) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  // playSong defined early so it can be used in handleSongEnded
  const playSong = useCallback(async (song, newQueue = []) => {
    // Lazy-init Web Audio equalizer
    if (!audioContextRef.current) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;
        const frequencies = [60, 230, 910, 4000, 14000];
        const filters = frequencies.map((freq, i) => {
          const filter = ctx.createBiquadFilter();
          filter.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking';
          filter.frequency.value = freq;
          filter.gain.value = 0;
          return filter;
        });
        filtersRef.current = filters;
        const src = ctx.createMediaElementSource(audioRef.current);
        let node = src;
        for (const f of filters) { node.connect(f); node = f; }
        node.connect(ctx.destination);
        setEqActive(true);
      } catch (e) {
        console.warn('Web Audio init failed:', e);
      }
    }

    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }

    let resolvedQueue = newQueue.length > 0 ? newQueue : queueRef.current;
    let resolvedIdx = resolvedQueue.findIndex(s => s.id === song.id);

    if (resolvedIdx === -1) {
      resolvedQueue = [...resolvedQueue, song];
      resolvedIdx = resolvedQueue.length - 1;
    }

    setQueue(resolvedQueue);
    setQueueIndex(resolvedIdx);
    setCurrentSong(song);
    currentSongRef.current = song;

    audioRef.current.src = `/api/library/songs/${song.id}/stream`;
    audioRef.current.playbackRate = audioRef.current.playbackRate || 1.0;

    try {
      await audioRef.current.play();
      setIsPlaying(true);

      if (token) {
        fetch(`/api/library/songs/${song.id}/history`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        }).catch(() => {});
      }
    } catch (err) {
      console.error('Audio play error:', err);
      addToast(`Error playing: ${song.title}`);
    }
  }, [token, addToast]);

  // Stable song-ended handler using refs — no stale closure issues
  const handleSongEnded = useCallback(() => {
    const rep = repeatRef.current;
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    const shuf = shuffleRef.current;

    if (rep === 'track') {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(console.error);
      return;
    }

    if (q.length === 0) return;

    let nextIdx;
    if (shuf) {
      nextIdx = Math.floor(Math.random() * q.length);
    } else {
      nextIdx = idx + 1;
    }

    // Always loop back to the start when we reach the end of the queue
    if (nextIdx >= q.length) {
      nextIdx = 0;
    }

    if (q[nextIdx]) {
      playSong(q[nextIdx], q);
    }
  }, [playSong]);

  // Mount audio event listeners once — stable via refs/callbacks
  useEffect(() => {
    const audio = audioRef.current;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDurationChange = () => setDuration(audio.duration || 0);
    const onEnded = () => handleSongEnded();
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [handleSongEnded]);

  // Load saved playback state on login
  useEffect(() => {
    if (!token || !user) {
      audioRef.current.pause();
      setCurrentSong(null);
      setIsPlaying(false);
      setQueue([]);
      setQueueIndex(-1);
      return;
    }

    const loadSavedState = async () => {
      try {
        const res = await fetch('/api/library/playback', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;

        const vol = data.volume ?? 0.8;
        const rate = data.playback_rate ?? 1.0;
        setVolume(vol);
        audioRef.current.volume = vol;
        setPlaybackRate(rate);
        audioRef.current.playbackRate = rate;

        if (data.queue_songs) {
          const songIds = JSON.parse(data.queue_songs);
          if (songIds?.length > 0) {
            const songsRes = await fetch('/api/library/songs?limit=500', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (songsRes.ok) {
              const allSongs = await songsRes.json();
              const loadedQueue = songIds.map(id => allSongs.find(s => s.id === id)).filter(Boolean);
              if (loadedQueue.length > 0) {
                setQueue(loadedQueue);
                const idx = loadedQueue.findIndex(s => s.id === data.current_song_id);
                const safeIdx = idx !== -1 ? idx : 0;
                setQueueIndex(safeIdx);
                setCurrentSong(loadedQueue[safeIdx]);
                audioRef.current.src = `/api/library/songs/${loadedQueue[safeIdx].id}/stream`;
                audioRef.current.currentTime = data.position || 0;
              }
            }
          }
        }
      } catch (err) {
        console.error('Failed to load saved playback state:', err);
      }
    };

    loadSavedState();
  }, [token, user]);

  // Periodically persist playback state (every 15s)
  useEffect(() => {
    if (!token || !user || !currentSong) return;
    const interval = setInterval(() => {
      const songIds = queueRef.current.map(s => s.id);
      fetch('/api/library/playback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          current_song_id: currentSongRef.current?.id,
          position: audioRef.current.currentTime,
          volume,
          playback_rate: audioRef.current.playbackRate,
          queue_songs: songIds
        })
      }).catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [token, user, currentSong, volume]);

  // --- Controls ---

  const togglePlay = useCallback(() => {
    if (!currentSongRef.current) return;
    if (audioContextRef.current?.state === 'suspended') audioContextRef.current.resume();
    if (audioRef.current.paused) {
      audioRef.current.play().catch(console.error);
    } else {
      audioRef.current.pause();
    }
  }, []);

  const seek = useCallback((time) => {
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const changeVolume = useCallback((val) => {
    const v = Math.max(0, Math.min(1, val));
    setVolume(v);
    setIsMuted(false);
    audioRef.current.volume = v;
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      audioRef.current.volume = next ? 0 : volume;
      return next;
    });
  }, [volume]);

  const changeSpeed = useCallback((rate) => {
    const speed = Math.max(0.5, Math.min(2.0, parseFloat(rate.toFixed(2))));
    setPlaybackRate(speed);
    audioRef.current.playbackRate = speed;
  }, []);

  const addToQueue = useCallback((song) => {
    setQueue(prev => {
      if (prev.some(s => s.id === song.id)) {
        addToast(`"${song.title}" is already in the queue.`);
        return prev;
      }
      addToast(`Added "${song.title}" to queue.`);
      return [...prev, song];
    });
  }, [addToast]);

  const nextSong = useCallback(() => {
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    if (q.length === 0) return;

    let nextIdx = shuffleRef.current
      ? Math.floor(Math.random() * q.length)
      : idx + 1;

    // Always loop back to start
    if (nextIdx >= q.length) nextIdx = 0;
    if (q[nextIdx]) playSong(q[nextIdx], q);
  }, [playSong]);

  const prevSong = useCallback(() => {
    if (audioRef.current.currentTime > 3) { seek(0); return; }
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    if (q.length === 0) return;

    let prevIdx = idx - 1;
    if (prevIdx < 0) {
      if (repeatRef.current === 'context') prevIdx = q.length - 1;
      else { seek(0); return; }
    }
    if (q[prevIdx]) playSong(q[prevIdx], q);
  }, [playSong, seek]);

  const toggleFavorite = useCallback(async (songId) => {
    if (!token) return false;
    try {
      const res = await fetch(`/api/library/songs/${songId}/favorite`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentSong(prev => prev?.id === songId ? { ...prev, is_favorite: data.isFavorite ? 1 : 0 } : prev);
        setQueue(prev => prev.map(s => s.id === songId ? { ...s, is_favorite: data.isFavorite ? 1 : 0 } : s));
        addToast(data.isFavorite ? 'Added to Favourites.' : 'Removed from Favourites.');

        // Also sync with the Favourites playlist
        fetch('/api/playlists/favourites/toggle', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ songId })
        }).then(() => {
          // Refresh sidebar playlists to update track counts
          window.dispatchEvent(new Event('refreshPlaylists'));
        }).catch(() => {});

        return data.isFavorite;
      }
    } catch (err) {
      console.error('Toggle favorite error:', err);
    }
    return false;
  }, [token, addToast]);

  const toggleShuffle = useCallback(() => {
    setShuffle(prev => {
      addToast(!prev ? 'Shuffle on.' : 'Shuffle off.');
      return !prev;
    });
  }, [addToast]);

  const toggleRepeat = useCallback(() => {
    setRepeat(prev => {
      const next = prev === 'off' ? 'context' : prev === 'context' ? 'track' : 'off';
      addToast(next === 'context' ? 'Repeat queue on.' : next === 'track' ? 'Repeat track on.' : 'Repeat off.');
      return next;
    });
  }, [addToast]);

  const changeEqGain = useCallback((bandIdx, gainValue) => {
    setEqGains(prev => {
      const next = [...prev];
      next[bandIdx] = gainValue;
      return next;
    });
    if (filtersRef.current[bandIdx]) {
      filtersRef.current[bandIdx].gain.value = gainValue;
    }
  }, []);

  const clearQueue = useCallback(() => {
    const cur = currentSongRef.current;
    setQueue(cur ? [cur] : []);
    setQueueIndex(cur ? 0 : -1);
    addToast('Queue cleared.');
  }, [addToast]);

  const saveState = useCallback(() => {
    if (!token || !currentSongRef.current) return;
    const songIds = queueRef.current.map(s => s.id);
    fetch('/api/library/playback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        current_song_id: currentSongRef.current.id,
        position: audioRef.current.currentTime,
        volume,
        playback_rate: audioRef.current.playbackRate,
        queue_songs: songIds
      })
    }).catch(() => {});
  }, [token, volume]);

  return (
    <PlaybackContext.Provider value={{
      currentSong, isPlaying, currentTime, duration,
      volume, isMuted, playbackRate,
      queue, queueIndex, shuffle, repeat,
      eqGains, eqActive, toasts,
      addToast, playSong, togglePlay, seek,
      changeVolume, toggleMute, changeSpeed,
      addToQueue, nextSong, prevSong,
      toggleFavorite, toggleShuffle, toggleRepeat,
      changeEqGain, clearQueue, saveState
    }}>
      {children}
    </PlaybackContext.Provider>
  );
};

export const usePlayback = () => useContext(PlaybackContext);
