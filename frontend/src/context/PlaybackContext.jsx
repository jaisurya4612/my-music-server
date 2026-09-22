import React, { createContext, useState, useEffect, useCallback, useContext } from 'react';
import { useAuth } from './AuthContext.jsx';
import AudioService from '../services/AudioService.js';

const PlaybackContext = createContext(null);

export const PlaybackProvider = ({ children }) => {
  const { token, user } = useAuth();

  // Mirror the AudioService state inside React state
  const [playerState, setPlayerState] = useState(AudioService.getState());
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  // Sync token and user with AudioService for remote updates
  useEffect(() => {
    AudioService.setAuth(token, user);
    if (token && user) {
      AudioService.loadPlaybackStateFromServer();
    }
  }, [token, user]);

  // Subscribe to AudioService state changes
  useEffect(() => {
    const unsubscribe = AudioService.subscribe((state) => {
      setPlayerState(state);
    });
    return unsubscribe;
  }, []);

  // Subscribe to AudioService toast alerts
  useEffect(() => {
    const unsubscribe = AudioService.subscribeToToasts((msg) => {
      addToast(msg);
    });
    return unsubscribe;
  }, [addToast]);

  // --- Proxied Commands ---
  const playSong = useCallback((song, newQueue = []) => {
    AudioService.playSong(song, newQueue);
  }, []);

  const togglePlay = useCallback(() => {
    AudioService.togglePlay();
  }, []);

  const seek = useCallback((time) => {
    AudioService.seek(time);
  }, []);

  const changeVolume = useCallback((val) => {
    AudioService.changeVolume(val);
  }, []);

  const toggleMute = useCallback(() => {
    AudioService.toggleMute();
  }, []);

  const changeSpeed = useCallback((rate) => {
    AudioService.changeSpeed(rate);
  }, []);

  const addToQueue = useCallback((song) => {
    AudioService.addToQueue(song);
  }, []);

  const nextSong = useCallback(() => {
    AudioService.nextSong();
  }, []);

  const prevSong = useCallback(() => {
    AudioService.prevSong();
  }, []);

  const toggleShuffle = useCallback(() => {
    AudioService.toggleShuffle();
  }, []);

  const toggleRepeat = useCallback(() => {
    AudioService.toggleRepeat();
  }, []);

  const changeEqGain = useCallback((bandIdx, gainValue) => {
    AudioService.changeEqGain(bandIdx, gainValue);
  }, []);

  const setReverb = useCallback((active) => {
    AudioService.setReverb(active);
  }, []);

  const setBassBoost = useCallback((active) => {
    AudioService.setBassBoost(active);
  }, []);

  const applyPreset = useCallback((preset) => {
    AudioService.applyPreset(preset);
  }, []);

  const clearQueue = useCallback(() => {
    AudioService.clearQueue();
  }, []);

  const saveState = useCallback(() => {
    AudioService._savePlaybackStateToServer();
  }, []);

  // Custom favorite handling with state propagation to AudioService
  const toggleFavorite = useCallback(async (songId) => {
    if (!token) return false;
    try {
      const res = await fetch(`/api/library/songs/${songId}/favorite`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const isFavVal = data.isFavorite ? 1 : 0;

        // Propagate updated favorites status to service properties
        if (AudioService.currentSong && AudioService.currentSong.id === songId) {
          AudioService.currentSong = { ...AudioService.currentSong, is_favorite: isFavVal };
          AudioService._saveLocal('currentSong', AudioService.currentSong);
        }
        AudioService.queue = AudioService.queue.map((s) =>
          s.id === songId ? { ...s, is_favorite: isFavVal } : s
        );
        AudioService._saveLocal('queue', AudioService.queue);
        AudioService.notify();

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

  const reorderQueue = useCallback((fromIndex, toIndex) => {
    AudioService.reorderQueue(fromIndex, toIndex);
  }, []);

  const removeFromQueue = useCallback((index) => {
    AudioService.removeFromQueue(index);
  }, []);

  const toggleStopRandom = useCallback(() => {
    AudioService.toggleStopRandom();
  }, []);

  const getAudioIntensity = useCallback(() => {
    return AudioService.getAudioIntensity();
  }, []);

  return (
    <PlaybackContext.Provider value={{
      currentSong: playerState.currentSong,
      isPlaying: playerState.isPlaying,
      currentTime: playerState.currentTime,
      duration: playerState.duration,
      volume: playerState.volume,
      isMuted: playerState.isMuted,
      playbackRate: playerState.playbackRate,
      queue: playerState.queue,
      queueIndex: playerState.queueIndex,
      shuffle: playerState.shuffle,
      repeat: playerState.repeat,
      isRandomMode: playerState.isRandomMode,
      stopRandom: playerState.stopRandom,
      eqGains: playerState.eqGains,
      eqActive: playerState.eqActive,
      isReverbActive: playerState.isReverbActive,
      isBassBoostActive: playerState.isBassBoostActive,
      toasts,
      addToast,
      playSong,
      togglePlay,
      seek,
      changeVolume,
      toggleMute,
      changeSpeed,
      addToQueue,
      reorderQueue,
      removeFromQueue,
      toggleStopRandom,
      getAudioIntensity,
      nextSong,
      prevSong,
      toggleFavorite,
      toggleShuffle,
      toggleRepeat,
      changeEqGain,
      clearQueue,
      saveState,
      setReverb,
      setBassBoost,
      applyPreset
    }}>
      {children}
    </PlaybackContext.Provider>
  );
};

export const usePlayback = () => useContext(PlaybackContext);
