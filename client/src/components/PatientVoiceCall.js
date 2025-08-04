// 📁 File Path: voice-call-system/client/src/components/PatientVoiceCall.js

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useSocket from '../hooks/useSocket';
import useWebRTC from '../hooks/useWebRTC';
import useProximity from '../hooks/useProximity';
import VoiceService from '../services/voiceService';
import '../styles/global.css';

const PatientVoiceCall = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  
  // State management
  const [sessionData, setSessionData] = useState(null);
  const [callState, setCallState] = useState('loading'); // loading, waiting, incoming, active, ended
  const [error, setError] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  
  // Audio refs
  const localAudioRef = useRef(null);
  const remoteAudioRef = useRef(null);
  
  // Timers
  const callTimerRef = useRef(null);
  const callStartTimeRef = useRef(null);

  // Custom hooks
  const {
    socket,
    isConnected,
    connectionError,
    roomStatus,
    peerStatus,
    callStatus,
    prescriptionData,
    clearError: clearSocketError
  } = useSocket(
    sessionId,
    'patient',
    sessionData?.patientInfo?.id || 'patient-id',
    sessionData?.patientInfo?.name || 'بیمار'
  );

  const {
    connectionState,
    localStream,
    remoteStream,
    isMuted,
    isCallActive,
    callQuality,
    error: webrtcError,
    startCall,
    answerCall,
    endCall,
    toggleMute,
    setupAudioElements,
    requestMicrophonePermission,
    checkWebRTCSupport,
    clearError: clearWebRTCError
  } = useWebRTC(socket, 'patient');

  const {
    isProximityActive,
    isScreenDimmed,
    proximitySupported,
    isInCallPosition,
    autoEnableProximity
  } = useProximity(isCallActive);

  // Initialize session on mount
  useEffect(() => {
    const initializeSession = async () => {
      try {
        setIsInitializing(true);
        
        // Validate session ID
        if (!VoiceService.validateSessionId(sessionId)) {
          throw new Error('شناسه جلسه نامعتبر است');
        }

        // Check WebRTC support
        if (!checkWebRTCSupport()) {
          throw new Error('مرورگر شما از تماس صوتی پشتیبانی نمی‌کند');
        }

        // Fetch session data
        const response = await VoiceService.getSession(sessionId);
        const parsedData = VoiceService.parseSessionData(response);
        
        if (!parsedData) {
          throw new Error('اطلاعات جلسه نامعتبر است');
        }

        setSessionData(parsedData);
        setCallState('waiting');
        
        console.log('✅ Patient session initialized:', parsedData);
        
      } catch (err) {
        console.error('❌ Failed to initialize session:', err);
        setError(err.message);
        setCallState('ended');
      } finally {
        setIsInitializing(false);
      }
    };

    if (sessionId) {
      initializeSession();
    }
  }, [sessionId, checkWebRTCSupport]);

  // Setup audio elements when streams are available
  useEffect(() => {
    if (localAudioRef.current && remoteAudioRef.current) {
      setupAudioElements(localAudioRef.current, remoteAudioRef.current);
    }
  }, [setupAudioElements]);

  // Monitor room status changes
  useEffect(() => {
    if (!roomStatus.doctorPresent && callState === 'waiting') {
      // Doctor not present yet
      return;
    }

    if (roomStatus.doctorPresent && callState === 'waiting') {
      // Doctor joined, ready for call
      console.log('👨‍⚕️ Doctor joined the room');
    }

    if (roomStatus.canStartCall && callState === 'waiting') {
      // Both parties present, show incoming call
      setCallState('incoming');
    }
  }, [roomStatus, callState]);

  // Monitor call status changes
  useEffect(() => {
    if (callStatus.isActive && callState !== 'active') {
      setCallState('active');
      startCallTimer();
    } else if (!callStatus.isActive && callState === 'active') {
      setCallState('ended');
      stopCallTimer();
    }
  }, [callStatus.isActive, callState]);

  // Handle WebRTC errors
  useEffect(() => {
    if (webrtcError) {
      setError(webrtcError);
      console.error('❌ WebRTC Error:', webrtcError);
    }
  }, [webrtcError]);

  // Handle socket errors
  useEffect(() => {
    if (connectionError) {
      setError(connectionError);
      console.error('❌ Socket Error:', connectionError);
    }
  }, [connectionError]);

  // Auto-enable proximity detection on mobile
  useEffect(() => {
    if (isCallActive && proximitySupported) {
      const cleanup = autoEnableProximity();
      return cleanup;
    }
  }, [isCallActive, proximitySupported, autoEnableProximity]);

  // Start call timer
  const startCallTimer = useCallback(() => {
    callStartTimeRef.current = new Date();
    setCallDuration(0);
    
    callTimerRef.current = setInterval(() => {
      if (callStartTimeRef.current) {
        const duration = Math.floor((new Date() - callStartTimeRef.current) / 1000);
        setCallDuration(duration);
      }
    }, 1000);
  }, []);

  // Stop call timer
  const stopCallTimer = useCallback(() => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    callStartTimeRef.current = null;
  }, []);

  // Request microphone permission
  const handleRequestPermission = async () => {
    try {
      const granted = await requestMicrophonePermission();
      setPermissionGranted(granted);
      
      if (granted) {
        clearError();
        console.log('✅ Microphone permission granted');
      }
    } catch (err) {
      setError('دسترسی به میکروفون رد شد');
    }
  };

  // Answer incoming call
  const handleAnswerCall = async () => {
    try {
      if (!permissionGranted) {
        await handleRequestPermission();
        if (!permissionGranted) return;
      }

      setError(null);
      clearWebRTCError();
      clearSocketError();
      
      console.log('📞 Patient answering call...');
      const success = await answerCall();
      
      if (success) {
        setCallState('active');
      } else {
        setError('خطا در پاسخ دادن به تماس');
      }
    } catch (err) {
      console.error('❌ Failed to answer call:', err);
      setError('خطا در پاسخ دادن به تماس');
    }
  };

  // Decline incoming call
  const handleDeclineCall = () => {
    console.log('📞 Patient declining call...');
    handleEndCall();
  };

  // End call
  const handleEndCall = () => {
    console.log('📞 Patient ending call...');
    endCall();
    stopCallTimer();
    setCallState('ended');
    
    // Navigate back after 2 seconds
    setTimeout(() => {
      navigate('/');
    }, 2000);
  };

  // Toggle mute
  const handleToggleMute = () => {
    const newMuteState = toggleMute();
    console.log(`🔇 Patient ${newMuteState ? 'muted' : 'unmuted'}`);
  };

  // Clear error message
  const clearError = () => {
    setError(null);
    clearWebRTCError();
    clearSocketError();
  };

  // Format call duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get status text
  const getStatusText = () => {
    if (isInitializing) return 'در حال بارگذاری...';
    if (error) return 'خطا در اتصال';
    if (!isConnected) return 'در حال اتصال...';
    
    switch (callState) {
      case 'loading':
        return 'در حال بارگذاری...';
      case 'waiting':
        return roomStatus.doctorPresent ? 'آماده برای تماس' : 'در انتظار پزشک...';
      case 'incoming':
        return 'تماس ورودی';
      case 'active':
        return isCallActive ? 'در تماس' : 'در حال برقراری...';
      case 'ended':
        return 'تماس پایان یافت';
      default:
        return 'نامشخص';
    }
  };

  // Get status color
  const getStatusColor = () => {
    if (error || !isConnected) return '#EF4444';
    if (callState === 'active' && isCallActive) return '#10B981';
    if (callState === 'incoming') return '#F59E0B';
    return '#9CA3AF';
  };

  // Show permission request if needed
  if (!permissionGranted && callState === 'incoming') {
    return (
      <div className="voice-call-container">
        <div className="permission-request">
          <div className="permission-icon">🎤</div>
          <h2 className="permission-title">دسترسی به میکروفون</h2>
          <p className="permission-message">
            برای شرکت در تماس صوتی، لطفاً دسترسی به میکروفون را تأیید کنید.
          </p>
          <button 
            className="permission-button"
            onClick={handleRequestPermission}
          >
            تأیید دسترسی
          </button>
        </div>
      </div>
    );
  }

  // Render main UI
  return (
    <div className="voice-call-container">
      {/* Hidden audio elements */}
      <audio ref={localAudioRef} className="audio-element" muted />
      <audio ref={remoteAudioRef} className="audio-element" />

      {/* Header */}
      <div className="call-header">
        <div 
          className="call-status" 
          style={{ color: getStatusColor() }}
        >
          {getStatusText()}
        </div>
        
        {callState === 'active' && callDuration > 0 && (
          <div className="call-timer">
            {formatDuration(callDuration)}
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="call-content">
        {isInitializing ? (
          // Loading state
          <div className="waiting-room">
            <div className="loading-spinner"></div>
            <div className="loading-text">در حال بارگذاری...</div>
          </div>
        ) : error ? (
          // Error state
          <div className="waiting-room">
            <div className="error-message">
              {error}
              <button className="retry-button" onClick={clearError}>
                تلاش مجدد
              </button>
            </div>
          </div>
        ) : (
          // Normal UI
          <>
            {/* Doctor info */}
            <div className={`user-avatar ${callState === 'incoming' ? 'incoming-call' : ''}`}>
              👨‍⚕️
            </div>
            
            <div className="user-info">
              <div className="user-name">
                {sessionData?.doctorInfo?.name || 'دکتر'}
              </div>
              <div className="user-role">
                {sessionData?.doctorInfo?.info?.specialization || 'پزشک عمومی'}
              </div>
            </div>

            {/* Connection status */}
            <div className="connection-status">
              <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}></div>
              <span>{isConnected ? 'متصل' : 'قطع'}</span>
            </div>

            {/* Call quality (during active call) */}
            {callState === 'active' && (
              <div className="call-quality">
                <div className={`quality-bars ${callQuality.quality}`}>
                  <div className="quality-bar"></div>
                  <div className="quality-bar"></div>
                  <div className="quality-bar"></div>
                  <div className="quality-bar"></div>
                </div>
                <span>کیفیت: {VoiceService.getQualityInfo(callQuality.quality).text}</span>
              </div>
            )}

            {/* Proximity indicator */}
            {isProximityActive && (
              <div className="connection-status">
                <span>📱 حالت مجاورت فعال</span>
              </div>
            )}

            {/* Waiting message */}
            {callState === 'waiting' && (
              <div className="waiting-room">
                <div className="waiting-message">
                  {roomStatus.doctorPresent 
                    ? 'در انتظار شروع تماس توسط پزشک...'
                    : 'در انتظار پیوستن پزشک به تماس...'
                  }
                </div>
                <div className="waiting-dots">
                  <div className="waiting-dot"></div>
                  <div className="waiting-dot"></div>
                  <div className="waiting-dot"></div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Call controls */}
      <div className={`call-controls ${callState === 'incoming' ? 'incoming' : ''}`}>
        {callState === 'incoming' && (
          <>
            <button 
              className="control-button decline-btn"
              onClick={handleDeclineCall}
              aria-label="رد تماس"
            >
              📞
            </button>
            <button 
              className="control-button answer-btn"
              onClick={handleAnswerCall}
              aria-label="پاسخ دادن"
            >
              📞
            </button>
          </>
        )}

        {callState === 'active' && (
          <>
            <button 
              className={`control-button mute-btn ${isMuted ? 'muted' : ''}`}
              onClick={handleToggleMute}
              aria-label={isMuted ? 'روشن کردن میکروفون' : 'خاموش کردن میکروفون'}
            >
              {isMuted ? '🔇' : '🎤'}
            </button>
            <button 
              className="control-button end-btn"
              onClick={handleEndCall}
              aria-label="پایان تماس"
            >
              📞
            </button>
          </>
        )}
      </div>

      {/* Screen reader announcements */}
      <div aria-live="polite" className="sr-only">
        {getStatusText()}
        {peerStatus.isMuted && 'پزشک میکروفون خود را خاموش کرده است'}
        {isProximityActive && 'حالت مجاورت فعال است'}
      </div>
    </div>
  );
};

export default PatientVoiceCall;
