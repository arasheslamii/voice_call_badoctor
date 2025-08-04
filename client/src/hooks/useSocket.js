// 📁 File Path: voice-call-system/client/src/hooks/useSocket.js

import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const useSocket = (sessionId, userType, userId, userName) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [roomStatus, setRoomStatus] = useState({
    doctorPresent: false,
    patientPresent: false,
    canStartCall: false,
    sessionData: null
  });
  const [peerStatus, setPeerStatus] = useState({
    isConnected: false,
    isMuted: false,
    userName: '',
    userType: ''
  });
  const [prescriptionData, setPrescriptionData] = useState({
    prescription: '',
    timestamp: null,
    doctorName: ''
  });
  const [callStatus, setCallStatus] = useState({
    isActive: false,
    startTime: null,
    endTime: null,
    startedBy: '',
    endedBy: ''
  });
  
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  // Initialize socket connection
  useEffect(() => {
    if (!sessionId || !userType || !userId || !userName) {
      console.warn('⚠️ Missing required parameters for socket connection');
      return;
    }

    console.log(`🔌 Initializing socket for ${userType}: ${userName}`);
    
    // Create socket connection
    const newSocket = io('http://localhost:5003', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: maxReconnectAttempts,
      timeout: 20000,
      forceNew: true
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    // Connection event handlers
    newSocket.on('connect', () => {
      console.log('✅ Socket connected:', newSocket.id);
      setIsConnected(true);
      setConnectionError(null);
      reconnectAttemptsRef.current = 0;
      
      // Join voice room
      newSocket.emit('join-voice-room', {
        sessionId,
        userType,
        userId,
        userName
      });
    });

    newSocket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      setIsConnected(false);
      setCallStatus(prev => ({ ...prev, isActive: false }));
      
      if (reason === 'io server disconnect') {
        // Server disconnected, try to reconnect
        handleReconnection();
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error);
      setConnectionError('خطا در اتصال به سرور');
      setIsConnected(false);
      handleReconnection();
    });

    // Voice room event handlers
    newSocket.on('room-status', (status) => {
      console.log('📋 Room status received:', status);
      setRoomStatus(status);
    });

    newSocket.on('user-joined', (data) => {
      console.log(`👤 User joined: ${data.userType} - ${data.userName}`);
      
      // Update peer status
      if (data.userType !== userType) {
        setPeerStatus({
          isConnected: true,
          isMuted: false,
          userName: data.userName,
          userType: data.userType
        });
      }
      
      // Update room status
      setRoomStatus(prev => ({
        ...prev,
        doctorPresent: data.userType === 'doctor' ? true : prev.doctorPresent,
        patientPresent: data.userType === 'patient' ? true : prev.patientPresent,
        canStartCall: prev.doctorPresent && prev.patientPresent
      }));
    });

    newSocket.on('user-left', (data) => {
      console.log(`👋 User left: ${data.userType} - ${data.userName}`);
      
      // Update peer status
      if (data.userType !== userType) {
        setPeerStatus(prev => ({
          ...prev,
          isConnected: false
        }));
      }
      
      // Update room status
      setRoomStatus(prev => ({
        ...prev,
        doctorPresent: data.userType === 'doctor' ? false : prev.doctorPresent,
        patientPresent: data.userType === 'patient' ? false : prev.patientPresent,
        canStartCall: false
      }));
      
      // End call if peer left
      setCallStatus(prev => ({
        ...prev,
        isActive: false,
        endTime: new Date(),
        endedBy: data.userType
      }));
    });

    // Call control event handlers
    newSocket.on('call-started', (data) => {
      console.log('📞 Call started by:', data.startedBy);
      setCallStatus({
        isActive: true,
        startTime: new Date(data.startTime),
        endTime: null,
        startedBy: data.startedBy,
        endedBy: ''
      });
    });

    newSocket.on('call-ended', (data) => {
      console.log('📞 Call ended by:', data.endedBy);
      setCallStatus(prev => ({
        ...prev,
        isActive: false,
        endTime: new Date(data.endTime),
        endedBy: data.endedBy
      }));
    });

    // Audio control event handlers
    newSocket.on('peer-audio-toggle', (data) => {
      console.log(`🔇 Peer ${data.isMuted ? 'muted' : 'unmuted'} audio`);
      setPeerStatus(prev => ({
        ...prev,
        isMuted: data.isMuted
      }));
    });

    // Prescription event handlers
    newSocket.on('prescription-updated', (data) => {
      console.log('📝 Prescription updated');
      setPrescriptionData({
        prescription: data.prescription,
        timestamp: new Date(data.timestamp),
        doctorName: data.doctorName
      });
    });

    // Call quality event handlers
    newSocket.on('call-quality-update', (data) => {
      console.log(`📊 Call quality from ${data.userType}:`, data.quality);
      // This can be used to show peer's connection quality
    });

    // Error event handlers
    newSocket.on('error', (error) => {
      console.error('❌ Socket error:', error);
      setConnectionError(error.message || 'خطای سرور');
    });

    newSocket.on('connection-replaced', () => {
      console.log('🔄 Connection replaced by new instance');
      setConnectionError('اتصال جدید برقرار شد');
    });

    // Cleanup on unmount
    return () => {
      console.log('🧹 Cleaning up socket connection...');
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      if (newSocket) {
        newSocket.removeAllListeners();
        newSocket.disconnect();
      }
      
      setSocket(null);
      setIsConnected(false);
    };
  }, [sessionId, userType, userId, userName]);

  // Handle reconnection logic
  const handleReconnection = useCallback(() => {
    if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      setConnectionError('اتصال قطع شد. لطفاً صفحه را رفرش کنید.');
      return;
    }

    reconnectAttemptsRef.current += 1;
    const delay = Math.pow(2, reconnectAttemptsRef.current) * 1000; // Exponential backoff
    
    console.log(`🔄 Attempting reconnection ${reconnectAttemptsRef.current}/${maxReconnectAttempts} in ${delay}ms...`);
    
    reconnectTimeoutRef.current = setTimeout(() => {
      if (socketRef.current) {
        socketRef.current.connect();
      }
    }, delay);
  }, []);

  // Manual reconnection
  const reconnect = useCallback(() => {
    console.log('🔄 Manual reconnection triggered');
    setConnectionError(null);
    reconnectAttemptsRef.current = 0;
    
    if (socketRef.current) {
      socketRef.current.connect();
    }
  }, []);

  // Update prescription (doctor only)
  const updatePrescription = useCallback((prescription) => {
    if (!socket || !isConnected) {
      console.warn('⚠️ Cannot update prescription: socket not connected');
      return false;
    }

    if (userType !== 'doctor') {
      console.warn('⚠️ Only doctors can update prescriptions');
      return false;
    }

    console.log('📝 Updating prescription...');
    socket.emit('prescription-update', { prescription });
    return true;
  }, [socket, isConnected, userType]);

  // Send call quality report
  const reportCallQuality = useCallback((quality, latency, packetLoss) => {
    if (!socket || !isConnected) return;

    socket.emit('call-quality-report', {
      quality,
      latency,
      packetLoss
    });
  }, [socket, isConnected]);

  // Notify about audio toggle
  const notifyAudioToggle = useCallback((isMuted) => {
    if (!socket || !isConnected) return;

    socket.emit('audio-toggle', { isMuted });
  }, [socket, isConnected]);

  // Notify call started
  const notifyCallStarted = useCallback(() => {
    if (!socket || !isConnected) return;

    socket.emit('call-started');
  }, [socket, isConnected]);

  // Notify call ended
  const notifyCallEnded = useCallback(() => {
    if (!socket || !isConnected) return;

    socket.emit('call-ended');
  }, [socket, isConnected]);

  // Get connection status summary
  const getConnectionStatus = useCallback(() => {
    return {
      isConnected,
      hasError: !!connectionError,
      error: connectionError,
      reconnectAttempts: reconnectAttemptsRef.current,
      canReconnect: reconnectAttemptsRef.current < maxReconnectAttempts,
      roomReady: roomStatus.canStartCall,
      peerConnected: peerStatus.isConnected,
      callActive: callStatus.isActive
    };
  }, [isConnected, connectionError, roomStatus.canStartCall, peerStatus.isConnected, callStatus.isActive]);

  // Clear connection error
  const clearError = useCallback(() => {
    setConnectionError(null);
  }, []);

  return {
    // Socket instance
    socket,
    
    // Connection states
    isConnected,
    connectionError,
    
    // Room status
    roomStatus,
    peerStatus,
    
    // Call status
    callStatus,
    
    // Prescription data
    prescriptionData,
    
    // Actions
    reconnect,
    updatePrescription,
    reportCallQuality,
    notifyAudioToggle,
    notifyCallStarted,
    notifyCallEnded,
    clearError,
    
    // Utilities
    getConnectionStatus
  };
};

export default useSocket;
