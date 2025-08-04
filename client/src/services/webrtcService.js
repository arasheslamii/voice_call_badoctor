// 📁 File Path: voice-call-system/client/src/services/webrtcService.js

class WebRTCService {
  constructor() {
    this.localStream = null;
    this.remoteStream = null;
    this.peerConnection = null;
    this.isInitiator = false;
    this.socket = null;
    this.connectionState = 'disconnected';
    this.audioContext = null;
    this.audioAnalyser = null;
    
    // WebRTC configuration with STUN servers
    this.rtcConfiguration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ],
      iceCandidatePoolSize: 10
    };

    // Audio constraints for high-quality voice
    this.audioConstraints = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000,
        channelCount: 1,
        volume: 1.0
      },
      video: false
    };

    // Event callbacks
    this.onConnectionStateChange = null;
    this.onRemoteStream = null;
    this.onLocalStream = null;
    this.onCallQualityChange = null;
    this.onError = null;
  }

  // Initialize WebRTC with Socket.IO
  init(socket) {
    this.socket = socket;
    this.setupSocketListeners();
    console.log('🎙️ WebRTC Service initialized');
  }

  // Setup Socket.IO event listeners for signaling
  setupSocketListeners() {
    if (!this.socket) return;

    // Handle WebRTC offer
    this.socket.on('webrtc-offer', async (data) => {
      console.log('📥 Received WebRTC offer');
      try {
        await this.handleOffer(data);
      } catch (error) {
        console.error('❌ Error handling offer:', error);
        this.handleError(error);
      }
    });

    // Handle WebRTC answer
    this.socket.on('webrtc-answer', async (data) => {
      console.log('📥 Received WebRTC answer');
      try {
        await this.handleAnswer(data);
      } catch (error) {
        console.error('❌ Error handling answer:', error);
        this.handleError(error);
      }
    });

    // Handle ICE candidates
    this.socket.on('webrtc-ice-candidate', async (data) => {
      try {
        await this.handleIceCandidate(data);
      } catch (error) {
        console.error('❌ Error handling ICE candidate:', error);
      }
    });

    // Handle peer audio toggle
    this.socket.on('peer-audio-toggle', (data) => {
      console.log(`🔇 Peer ${data.isMuted ? 'muted' : 'unmuted'} audio`);
      // UI can use this to show peer mute status
    });
  }

  // Initialize local audio stream
  async initLocalStream() {
    try {
      console.log('🎤 Requesting microphone access...');
      this.localStream = await navigator.mediaDevices.getUserMedia(this.audioConstraints);
      
      console.log('✅ Microphone access granted');
      
      // Setup audio analysis for quality monitoring
      this.setupAudioAnalysis();
      
      if (this.onLocalStream) {
        this.onLocalStream(this.localStream);
      }
      
      return this.localStream;
    } catch (error) {
      console.error('❌ Error accessing microphone:', error);
      this.handleError(new Error('میکروفون در دسترس نیست. لطفاً دسترسی را تأیید کنید.'));
      throw error;
    }
  }

  // Setup audio analysis for call quality monitoring
  setupAudioAnalysis() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = this.audioContext.createMediaStreamSource(this.localStream);
      this.audioAnalyser = this.audioContext.createAnalyser();
      this.audioAnalyser.fftSize = 256;
      source.connect(this.audioAnalyser);
      
      // Start monitoring audio levels
      this.monitorAudioQuality();
    } catch (error) {
      console.warn('⚠️ Audio analysis setup failed:', error);
    }
  }

  // Monitor audio quality and report to server
  monitorAudioQuality() {
    if (!this.audioAnalyser) return;

    const dataArray = new Uint8Array(this.audioAnalyser.frequencyBinCount);
    
    const checkQuality = () => {
      if (this.connectionState !== 'connected') return;
      
      this.audioAnalyser.getByteFrequencyData(dataArray);
      
      // Calculate audio level
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      const audioLevel = Math.round((average / 255) * 100);
      
      // Get connection stats
      if (this.peerConnection) {
        this.peerConnection.getStats().then(stats => {
          let latency = 0;
          let packetLoss = 0;
          let quality = 'good';
          
          stats.forEach(report => {
            if (report.type === 'inbound-rtp' && report.mediaType === 'audio') {
              packetLoss = report.packetsLost || 0;
            }
            if (report.type === 'candidate-pair' && report.state === 'succeeded') {
              latency = report.currentRoundTripTime ? report.currentRoundTripTime * 1000 : 0;
            }
          });
          
          // Determine quality based on latency and packet loss
          if (latency > 300 || packetLoss > 5) {
            quality = 'poor';
          } else if (latency > 150 || packetLoss > 2) {
            quality = 'fair';
          }
          
          // Report quality to server
          if (this.socket) {
            this.socket.emit('call-quality-report', {
              quality,
              latency: Math.round(latency),
              packetLoss,
              audioLevel
            });
          }
          
          // Notify UI
          if (this.onCallQualityChange) {
            this.onCallQualityChange({
              quality,
              latency: Math.round(latency),
              packetLoss,
              audioLevel
            });
          }
        });
      }
      
      // Continue monitoring
      setTimeout(checkQuality, 2000);
    };
    
    setTimeout(checkQuality, 1000);
  }

  // Create peer connection
  createPeerConnection() {
    console.log('🔗 Creating peer connection...');
    
    this.peerConnection = new RTCPeerConnection(this.rtcConfiguration);
    
    // Add local stream tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        this.peerConnection.addTrack(track, this.localStream);
      });
    }
    
    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      console.log('📥 Received remote stream');
      this.remoteStream = event.streams[0];
      if (this.onRemoteStream) {
        this.onRemoteStream(this.remoteStream);
      }
    };
    
    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit('webrtc-ice-candidate', {
          candidate: event.candidate
        });
      }
    };
    
    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      const state = this.peerConnection.connectionState;
      console.log('🔗 Connection state changed:', state);
      this.connectionState = state;
      
      if (this.onConnectionStateChange) {
        this.onConnectionStateChange(state);
      }
      
      if (state === 'failed' || state === 'disconnected') {
        this.handleConnectionFailure();
      }
    };
    
    // Handle ICE connection state
    this.peerConnection.oniceconnectionstatechange = () => {
      const state = this.peerConnection.iceConnectionState;
      console.log('🧊 ICE connection state:', state);
      
      if (state === 'failed') {
        this.handleConnectionFailure();
      }
    };
    
    return this.peerConnection;
  }

  // Start call as initiator (usually doctor)
  async startCall() {
    try {
      console.log('📞 Starting call...');
      
      // Initialize local stream
      await this.initLocalStream();
      
      // Create peer connection
      this.createPeerConnection();
      this.isInitiator = true;
      
      // Create offer
      const offer = await this.peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false
      });
      
      await this.peerConnection.setLocalDescription(offer);
      
      // Send offer through socket
      if (this.socket) {
        this.socket.emit('webrtc-offer', {
          offer: offer,
          timestamp: Date.now()
        });
      }
      
      console.log('📤 Call offer sent');
      
    } catch (error) {
      console.error('❌ Error starting call:', error);
      this.handleError(error);
    }
  }

  // Answer incoming call
  async answerCall() {
    try {
      console.log('📞 Answering call...');
      
      // Initialize local stream
      await this.initLocalStream();
      
      if (!this.peerConnection) {
        console.error('❌ No peer connection available to answer');
        return;
      }
      
      // Create answer
      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);
      
      // Send answer through socket
      if (this.socket) {
        this.socket.emit('webrtc-answer', {
          answer: answer,
          timestamp: Date.now()
        });
      }
      
      console.log('📤 Call answer sent');
      
    } catch (error) {
      console.error('❌ Error answering call:', error);
      this.handleError(error);
    }
  }

  // Handle incoming offer
  async handleOffer(data) {
    console.log('📥 Handling WebRTC offer');
    
    // Create peer connection if not exists
    if (!this.peerConnection) {
      this.createPeerConnection();
    }
    
    // Set remote description
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
    console.log('✅ Remote description set');
  }

  // Handle incoming answer
  async handleAnswer(data) {
    console.log('📥 Handling WebRTC answer');
    
    if (!this.peerConnection) {
      console.error('❌ No peer connection to handle answer');
      return;
    }
    
    // Set remote description
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
    console.log('✅ Call connection established');
  }

  // Handle ICE candidate
  async handleIceCandidate(data) {
    if (!this.peerConnection) {
      console.warn('⚠️ Received ICE candidate but no peer connection');
      return;
    }
    
    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
    } catch (error) {
      console.error('❌ Error adding ICE candidate:', error);
    }
  }

  // Toggle microphone mute
  toggleMute() {
    if (!this.localStream) return false;
    
    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      const isMuted = !audioTrack.enabled;
      
      // Notify peer about mute status
      if (this.socket) {
        this.socket.emit('audio-toggle', { isMuted });
      }
      
      console.log(`🔇 Microphone ${isMuted ? 'muted' : 'unmuted'}`);
      return isMuted;
    }
    
    return false;
  }

  // End call
  endCall() {
    console.log('📞 Ending call...');
    
    try {
      // Stop local stream
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => {
          track.stop();
        });
        this.localStream = null;
      }
      
      // Close peer connection
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }
      
      // Close audio context
      if (this.audioContext) {
        this.audioContext.close();
        this.audioContext = null;
      }
      
      // Notify server
      if (this.socket) {
        this.socket.emit('call-ended');
      }
      
      this.connectionState = 'disconnected';
      
      console.log('✅ Call ended successfully');
      
    } catch (error) {
      console.error('❌ Error ending call:', error);
    }
  }

  // Handle connection failure
  handleConnectionFailure() {
    console.warn('⚠️ Connection failure detected, attempting to reconnect...');
    
    // Implement reconnection logic
    setTimeout(() => {
      if (this.connectionState === 'failed' || this.connectionState === 'disconnected') {
        this.reconnect();
      }
    }, 2000);
  }

  // Reconnect after failure
  async reconnect() {
    console.log('🔄 Attempting to reconnect...');
    
    try {
      // Clean up old connection
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }
      
      // Create new connection
      this.createPeerConnection();
      
      if (this.isInitiator) {
        await this.startCall();
      }
      
    } catch (error) {
      console.error('❌ Reconnection failed:', error);
      this.handleError(error);
    }
  }

  // Handle errors
  handleError(error) {
    console.error('💥 WebRTC Error:', error);
    
    if (this.onError) {
      this.onError(error);
    }
  }

  // Get connection statistics
  async getConnectionStats() {
    if (!this.peerConnection) return null;
    
    try {
      const stats = await this.peerConnection.getStats();
      const result = {
        connectionState: this.connectionState,
        iceConnectionState: this.peerConnection.iceConnectionState,
        localCandidates: 0,
        remoteCandidates: 0,
        bytesSent: 0,
        bytesReceived: 0,
        packetsLost: 0,
        jitter: 0,
        roundTripTime: 0
      };
      
      stats.forEach(report => {
        if (report.type === 'local-candidate') {
          result.localCandidates++;
        } else if (report.type === 'remote-candidate') {
          result.remoteCandidates++;
        } else if (report.type === 'outbound-rtp') {
          result.bytesSent += report.bytesSent || 0;
        } else if (report.type === 'inbound-rtp') {
          result.bytesReceived += report.bytesReceived || 0;
          result.packetsLost += report.packetsLost || 0;
          result.jitter = report.jitter || 0;
        } else if (report.type === 'candidate-pair' && report.state === 'succeeded') {
          result.roundTripTime = report.currentRoundTripTime || 0;
        }
      });
      
      return result;
    } catch (error) {
      console.error('❌ Error getting connection stats:', error);
      return null;
    }
  }

  // Clean up resources
  cleanup() {
    console.log('🧹 Cleaning up WebRTC resources...');
    
    this.endCall();
    
    // Remove socket listeners
    if (this.socket) {
      this.socket.off('webrtc-offer');
      this.socket.off('webrtc-answer');
      this.socket.off('webrtc-ice-candidate');
      this.socket.off('peer-audio-toggle');
    }
    
    // Reset callbacks
    this.onConnectionStateChange = null;
    this.onRemoteStream = null;
    this.onLocalStream = null;
    this.onCallQualityChange = null;
    this.onError = null;
  }
}

export default WebRTCService;
