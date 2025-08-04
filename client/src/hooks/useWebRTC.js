// 📁 File Path: voice-call-system/client/src/hooks/useWebRTC.js

import { useState, useEffect, useRef, useCallback } from 'react';
import WebRTCService from '../services/webrtcService';

const useWebRTC = (socket, userType) => {
  const [connectionState, setConnectionState] = useState('disconnected');
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callQuality, setCallQuality] = useState({
    quality: 'good',
    latency: 0,
    packetLoss: 0,
    audioLevel: 0
  });
  const [error, setError] = useState(null);
  const [isInitializing, setIsInitializing] = useState(false);
  
  const webrtcServiceRef = useRef(null);
  const localAudioRef = useRef(null);
  const remoteAudioRef = useRef(null);

  // Initialize WebRTC service
  useEffect(() => {
    if (!socket) return;

    console.log(`🎙️ Initializing WebRTC for ${userType}...`);
    setIsInitializing(true);

    // Create WebRTC service instance
    webrtcServiceRef.current = new WebRTCService();
    const webrtcService = webrtcServiceRef.current;

    // Setup event callbacks
    webrtcService.onConnectionStateChange = (state) => {
      console.log(`🔗 Connection state: ${state}`);
      setConnectionState(state);
      
      if (state === 'connected') {
        setIsCallActive(true);
        setError(null);
      } else if (state === 'failed' || state === 'disconnected') {
        setIsCallActive(false);
      }
    };

    webrtcService.onLocalStream = (stream) => {
      console.log('🎤 Local stream received');
      setLocalStream(stream);
      
      // Attach to audio element for monitoring (muted to prevent feedback)
      if (localAudioRef.current) {
        localAudioRef.current.srcObject = stream;
        localAudioRef.current.muted = true; // Always mute local audio to prevent feedback
      }
    };

    webrtcService.onRemoteStream = (stream) => {
      console.log('🔊 Remote stream received');
      setRemoteStream(stream);
      
      // Attach to audio element for playback
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = stream;
        remoteAudioRef.current.play().catch(e => {
          console.warn('⚠️ Auto-play prevented, will play on user interaction');
        });
      }
    };

    webrtcService.onCallQualityChange = (quality) => {
      setCallQuality(quality);
    };

    webrtcService.onError = (err) => {
      console.error('💥 WebRTC Error:', err);
      setError(err.message || 'خطا در برقراری تماس');
      setIsCallActive(false);
    };

    // Initialize with socket
    webrtcService.init(socket);
    setIsInitializing(false);

    // Cleanup on unmount
    return () => {
      console.log('🧹 Cleaning up WebRTC hook...');
      if (webrtcServiceRef.current) {
        webrtcServiceRef.current.cleanup();
      }
    };
  }, [socket, userType]);

  // Start call (usually called by doctor)
  const startCall = useCallback(async () => {
    if (!webrtcServiceRef.current) {
      setError('WebRTC service not initialized');
      return false;
    }

    try {
      setError(null);
      setIsInitializing(true);
      
      console.log('📞 Starting call...');
      await webrtcServiceRef.current.startCall();
      
      // Notify server that call started
      if (socket) {
        socket.emit('call-started');
      }
      
      setIsInitializing(false);
      return true;
    } catch (err) {
      console.error('❌ Failed to start call:', err);
      setError('خطا در شروع تماس');
      setIsInitializing(false);
      return false;
    }
  }, [socket]);

  // Answer call (usually called by patient)
  const answerCall = useCallback(async () => {
    if (!webrtcServiceRef.current) {
      setError('WebRTC service not initialized');
      return false;
    }

    try {
      setError(null);
      setIsInitializing(true);
      
      console.log('📞 Answering call...');
      await webrtcServiceRef.current.answerCall();
      
      // Notify server that call started
      if (socket) {
        socket.emit('call-started');
      }
      
      setIsInitializing(false);
      return true;
    } catch (err) {
      console.error('❌ Failed to answer call:', err);
      setError('خطا در پاسخ دادن به تماس');
      setIsInitializing(false);
      return false;
    }
  }, [socket]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (!webrtcServiceRef.current) return false;

    try {
      const newMuteState = webrtcServiceRef.current.toggleMute();
      setIsMuted(newMuteState);
      console.log(`🔇 Audio ${newMuteState ? 'muted' : 'unmuted'}`);
      return newMuteState;
    } catch (err) {
      console.error('❌ Failed to toggle mute:', err);
      setError('خطا در تغییر وضعیت میکروفون');
      return isMuted;
    }
  }, [isMuted]);

  // End call
  const endCall = useCallback(() => {
    if (!webrtcServiceRef.current) return;

    try {
      console.log('📞 Ending call...');
      webrtcServiceRef.current.endCall();
      
      // Reset states
      setIsCallActive(false);
      setConnectionState('disconnected');
      setLocalStream(null);
      setRemoteStream(null);
      setIsMuted(false);
      setError(null);
      
      // Clear audio elements
      if (localAudioRef.current) {
        localAudioRef.current.srcObject = null;
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = null;
      }
      
    } catch (err) {
      console.error('❌ Failed to end call:', err);
      setError('خطا در قطع تماس');
    }
  }, []);

  // Setup audio elements (call this from component)
  const setupAudioElements = useCallback((localAudioElement, remoteAudioElement) => {
    localAudioRef.current = localAudioElement;
    remoteAudioRef.current = remoteAudioElement;
    
    // If streams already exist, attach them
    if (localStream && localAudioElement) {
      localAudioElement.srcObject = localStream;
      localAudioElement.muted = true;
    }
    
    if (remoteStream && remoteAudioElement) {
      remoteAudioElement.srcObject = remoteStream;
      remoteAudioElement.play().catch(e => {
        console.warn('⚠️ Auto-play prevented');
      });
    }
  }, [localStream, remoteStream]);

  // Request microphone permission (call before starting/answering call)
  const requestMicrophonePermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      // Stop the test stream
      stream.getTracks().forEach(track => track.stop());
      
      console.log('✅ Microphone permission granted');
      return true;
    } catch (err) {
      console.error('❌ Microphone permission denied:', err);
      setError('لطفاً دسترسی به میکروفون را تأیید کنید');
      return false;
    }
  }, []);

  // Check if browser supports WebRTC
  const checkWebRTCSupport = useCallback(() => {
    const isSupported = !!(
      window.RTCPeerConnection && 
      navigator.mediaDevices && 
      navigator.mediaDevices.getUserMedia
    );
    
    if (!isSupported) {
      setError('مرورگر شما از تماس صوتی پشتیبانی نمی‌کند');
    }
    
    return isSupported;
  }, []);

  // Clear error message
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // States
    connectionState,
    localStream,
    remoteStream,
    isMuted,
    isCallActive,
    callQuality,
    error,
    
    // Actions
    startCall,
    answerCall,
    endCall,
    toggleMute,
    setupAudioElements,
    requestMicrophonePermission,
    checkWebRTCSupport,
    clearError
  };
};

export default useWebRTC;
