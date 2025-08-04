// 📁 File Path: voice-call-system/client/src/components/DoctorVoiceCall.js

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useSocket from '../hooks/useSocket';
import useWebRTC from '../hooks/useWebRTC';
import useProximity from '../hooks/useProximity';
import VoiceService from '../services/voiceService';
import PatientInfo from './PatientInfo';
import PrescriptionBox from './PrescriptionBox';
import '../styles/global.css';
import '../styles/doctor-call.css';

const DoctorVoiceCall = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  
  // State management
  const [sessionData, setSessionData] = useState(null);
  const [callState, setCallState] = useState('loading'); // loading, waiting, active, ended
  const [error, setError] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showPatientInfo, setShowPatientInfo] = useState(true);
  const [showPrescription, setShowPrescription] = useState(false);
  const [prescription, setPrescription] = useState('');
  const [isLandscape, setIsLandscape] = useState(false);
  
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
    updatePrescription,
    clearError: clearSocketError
  } = useSocket(
    sessionId,
    'doctor',
    sessionData?.doctorInfo?.id || 'doctor-id',
    sessionData?.doctorInfo?.name || 'دکتر'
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
  } = useWebRTC(socket, 'doctor');

  const {
    isProximityActive,
    isScreenDimmed,
    proximitySupported,
    isInCallPosition,
    autoEnableProximity
  } = useProximity(isCallActive);

  // Monitor orientation changes
  useEffect(() => {
    const checkOrientation = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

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
        
        console.log('✅ Doctor session initialized:', parsedData);
        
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
    if (!roomStatus.patientPresent && callState === 'waiting') {
      // Patient not present yet
      return;
    }

    if (roomStatus.patientPresent && callState === 'waiting') {
      // Patient joined, ready to start call
      console.log('👤 Patient joined the room');
    }
  }, [roomStatus, callState]);

  // Monitor call status changes
  useEffect(() => {
    if (callStatus.isActive && callState !== 'active') {
      setCallState('active');
      startCallTimer();
      setShowPrescription(true); // Show prescription panel during call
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

  // Update prescription when receiving updates
  useEffect(() => {
    if (prescriptionData.prescription !== prescription) {
      setPrescription(prescriptionData.prescription);
    }
  }, [prescriptionData, prescription]);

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

  // Start call as doctor
  const handleStartCall = async () => {
    try {
      if (!permissionGranted) {
        await handleRequestPermission();
        if (!permissionGranted) return;
      }

      if (!roomStatus.patientPresent) {
        setError('بیمار هنوز وارد جلسه نشده است');
        return;
      }

      setError(null);
      clearWebRTCError();
      clearSocketError();
      
      console.log('📞 Doctor starting call...');
      const success = await startCall();
      
      if (success) {
        setCallState('active');
      } else {
        setError('خطا در شروع تماس');
      }
    } catch (err) {
      console.error('❌ Failed to start call:', err);
      setError('خطا در شروع تماس');
    }
  };

  // End call
  const handleEndCall = () => {
    console.log('📞 Doctor ending call...');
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
    console.log(`🔇 Doctor ${newMuteState ? 'muted' : 'unmuted'}`);
  };

  // Handle prescription update
  const handlePrescriptionUpdate = useCallback((newPrescription) => {
    setPrescription(newPrescription);
    if (updatePrescription) {
      updatePrescription(newPrescription);
      console.log('📝 Prescription updated:', newPrescription.length, 'characters');
    }
  }, [updatePrescription]);

  // Toggle patient info panel
  const togglePatientInfo = () => {
    setShowPatientInfo(!showPatientInfo);
  };

  // Toggle prescription panel
  const togglePrescription = () => {
    setShowPrescription(!showPrescription);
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
        return roomStatus.patientPresent ? 'آماده برای شروع تماس' : 'در انتظار بیمار...';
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
    if (callState === 'waiting' && roomStatus.patientPresent) return '#F59E0B';
    return '#9CA3AF';
  };

  // Show permission request if needed
  if (!permissionGranted && callState === 'waiting' && roomStatus.patientPresent) {
    return (
      <div className="voice-call-container">
        <div className="permission-request">
          <div className="permission-icon">🎤</div>
          <h2 className="permission-title">دسترسی به میکروفون</h2>
          <p className="permission-message">
            برای شروع تماس صوتی، لطفاً دسترسی به میکروفون را تأیید کنید.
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
    <div className={`doctor-voice-container ${isLandscape ? 'landscape' : 'portrait'}`}>
      {/* Hidden audio elements */}
      <audio ref={localAudioRef} className="audio-element" muted />
      <audio ref={remoteAudioRef} className="audio-element" />

      {/* Left Panel - Patient Info */}
      {(showPatientInfo || isLandscape) && (
        <div className={`patient-panel ${!showPatientInfo && !isLandscape ? 'hidden' : ''}`}>
          <div className="panel-header">
            <h3>اطلاعات بیمار</h3>
            <button 
              className="panel-toggle-btn"
              onClick={togglePatientInfo}
              aria-label="بستن پنل اطلاعات بیمار"
            >
              ✕
            </button>
          </div>
          <PatientInfo 
            patientData={sessionData?.patientInfo} 
            isCallActive={isCallActive}
          />
        </div>
      )}

      {/* Main Call Area */}
      <div className="main-call-area">
        {/* Header */}
        <div className="call-header">
          <div className="call-controls-header">
            {!showPatientInfo && !isLandscape && (
              <button 
                className="info-toggle-btn"
                onClick={togglePatientInfo}
                aria-label="نمایش اطلاعات بیمار"
              >
                👤
              </button>
            )}
            
            <div className="call-status-info">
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

            {callState === 'active' && (
              <button 
                className="prescription-toggle-btn"
                onClick={togglePrescription}
                aria-label="نمایش نسخه"
              >
                📝
              </button>
            )}
          </div>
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
              {/* Patient avatar */}
              <div className="user-avatar">
                👤
              </div>
              
              <div className="user-info">
                <div className="user-name">
                  {sessionData?.patientInfo?.name || 'بیمار'}
                </div>
                <div className="user-role">
                  {sessionData?.patientInfo?.info?.age ? 
                    `${sessionData.patientInfo.info.age} ساله` : 
                    'بیمار'
                  }
                </div>
              </div>

              {/* Connection status */}
              <div className="connection-status">
                <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}></div>
                <span>{isConnected ? 'متصل' : 'قطع'}</span>
                {peerStatus.isConnected && (
                  <span className="peer-status">• بیمار متصل</span>
                )}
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
                  {callQuality.latency > 0 && (
                    <span className="latency-info">
                      • تأخیر: {callQuality.latency}ms
                    </span>
                  )}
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
                    {roomStatus.patientPresent 
                      ? 'بیمار آماده است. می‌توانید تماس را شروع کنید.'
                      : 'در انتظار پیوستن بیمار به جلسه...'
                    }
                  </div>
                  {!roomStatus.patientPresent && (
                    <div className="waiting-dots">
                      <div className="waiting-dot"></div>
                      <div className="waiting-dot"></div>
                      <div className="waiting-dot"></div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Call controls */}
        <div className="call-controls">
          {callState === 'waiting' && roomStatus.patientPresent && (
            <button 
              className="control-button start-btn"
              onClick={handleStartCall}
              aria-label="شروع تماس"
            >
              📞
            </button>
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
      </div>

      {/* Right Panel - Prescription */}
      {showPrescription && callState === 'active' && (
        <div className="prescription-panel">
          <div className="panel-header">
            <h3>نسخه پزشکی</h3>
            <button 
              className="panel-toggle-btn"
              onClick={togglePrescription}
              aria-label="بستن پنل نسخه"
            >
              ✕
            </button>
          </div>
          <PrescriptionBox 
            prescription={prescription}
            onPrescriptionChange={handlePrescriptionUpdate}
            patientName={sessionData?.patientInfo?.name}
            doctorName={sessionData?.doctorInfo?.name}
            isCallActive={isCallActive}
          />
        </div>
      )}

      {/* Screen reader announcements */}
      <div aria-live="polite" className="sr-only">
        {getStatusText()}
        {peerStatus.isMuted && 'بیمار میکروفون خود را خاموش کرده است'}
        {isProximityActive && 'حالت مجاورت فعال است'}
        {callState === 'active' && prescription.length > 0 && 'نسخه پزشکی نوشته شده است'}
      </div>
    </div>
  );
};

export default DoctorVoiceCall;
