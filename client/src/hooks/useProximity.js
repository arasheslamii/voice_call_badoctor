// 📁 File Path: voice-call-system/client/src/hooks/useProximity.js

import { useState, useEffect, useCallback, useRef } from 'react';

const useProximity = (isCallActive = false) => {
  const [isProximityActive, setIsProximityActive] = useState(false);
  const [isScreenDimmed, setIsScreenDimmed] = useState(false);
  const [proximitySupported, setProximitySupported] = useState(false);
  const [deviceOrientation, setDeviceOrientation] = useState('portrait');
  
  const wakeLockRef = useRef(null);
  const proximityTimeoutRef = useRef(null);
  const orientationTimeoutRef = useRef(null);

  // Check if device supports proximity detection
  useEffect(() => {
    const checkProximitySupport = () => {
      // Check for various proximity/ambient light APIs
      const hasProximity = 'ondeviceproximity' in window ||
                          'DeviceProximityEvent' in window ||
                          'AmbientLightSensor' in window ||
                          'ProximitySensor' in window;
      
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      
      const supported = (hasProximity || isMobile || hasTouchScreen) && 'wakeLock' in navigator;
      setProximitySupported(supported);
      
      console.log(`📱 Proximity support: ${supported ? 'Yes' : 'No'}`);
      console.log(`📱 Mobile device: ${isMobile ? 'Yes' : 'No'}`);
      console.log(`📱 Touch screen: ${hasTouchScreen ? 'Yes' : 'No'}`);
      
      return supported;
    };

    checkProximitySupport();
  }, []);

  // Monitor device orientation
  useEffect(() => {
    if (!proximitySupported) return;

    const handleOrientationChange = () => {
      // Clear any pending timeout
      if (orientationTimeoutRef.current) {
        clearTimeout(orientationTimeoutRef.current);
      }

      // Delay to get accurate orientation after change
      orientationTimeoutRef.current = setTimeout(() => {
        const orientation = window.screen?.orientation?.type || 'portrait-primary';
        const newOrientation = orientation.includes('portrait') ? 'portrait' : 'landscape';
        
        console.log(`📱 Device orientation: ${newOrientation}`);
        setDeviceOrientation(newOrientation);
      }, 100);
    };

    // Listen for orientation changes
    window.addEventListener('orientationchange', handleOrientationChange);
    window.addEventListener('resize', handleOrientationChange);
    
    // Initial orientation
    handleOrientationChange();

    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('resize', handleOrientationChange);
      
      if (orientationTimeoutRef.current) {
        clearTimeout(orientationTimeoutRef.current);
      }
    };
  }, [proximitySupported]);

  // Setup proximity detection during active calls
  useEffect(() => {
    if (!proximitySupported || !isCallActive) {
      // Reset states when call is not active
      setIsProximityActive(false);
      setIsScreenDimmed(false);
      releaseWakeLock();
      return;
    }

    console.log('📱 Setting up proximity detection for active call...');

    let proximityHandler = null;
    let ambientLightHandler = null;
    let deviceMotionHandler = null;

    // Method 1: Device Proximity Event (Firefox, some Android browsers)
    if ('ondeviceproximity' in window) {
      proximityHandler = (event) => {
        const isNear = event.value < event.max * 0.1; // Within 10% of max distance
        handleProximityChange(isNear);
      };
      
      window.addEventListener('deviceproximity', proximityHandler);
      console.log('📱 Using deviceproximity API');
    }

    // Method 2: Ambient Light Sensor (as proximity fallback)
    else if ('AmbientLightSensor' in window) {
      try {
        const sensor = new AmbientLightSensor({ frequency: 60 });
        
        ambientLightHandler = () => {
          const isNear = sensor.illuminance < 10; // Very low light = proximity
          handleProximityChange(isNear);
        };
        
        sensor.addEventListener('reading', ambientLightHandler);
        sensor.start();
        console.log('📱 Using AmbientLightSensor API');
      } catch (error) {
        console.warn('⚠️ AmbientLightSensor not available:', error);
      }
    }

    // Method 3: Device Motion Detection (accelerometer-based proximity simulation)
    else if ('DeviceMotionEvent' in window && deviceOrientation === 'portrait') {
      let lastAcceleration = { x: 0, y: 0, z: 0 };
      let stableCount = 0;
      
      deviceMotionHandler = (event) => {
        if (!event.acceleration) return;
        
        const { x, y, z } = event.acceleration;
        
        // Calculate acceleration change
        const deltaX = Math.abs(x - lastAcceleration.x);
        const deltaY = Math.abs(y - lastAcceleration.y);
        const deltaZ = Math.abs(z - lastAcceleration.z);
        
        const totalDelta = deltaX + deltaY + deltaZ;
        
        // If device is very stable (< 0.5 m/s²) for 3+ readings, assume proximity
        if (totalDelta < 0.5) {
          stableCount++;
          if (stableCount >= 3) {
            handleProximityChange(true);
          }
        } else {
          stableCount = 0;
          handleProximityChange(false);
        }
        
        lastAcceleration = { x, y, z };
      };
      
      window.addEventListener('devicemotion', deviceMotionHandler);
      console.log('📱 Using DeviceMotion API for proximity simulation');
    }

    // Method 4: Visibility API as fallback (when tab becomes hidden)
    const visibilityHandler = () => {
      if (document.hidden) {
        console.log('📱 Tab hidden, assuming proximity');
        handleProximityChange(true);
      } else {
        console.log('📱 Tab visible, assuming no proximity');
        handleProximityChange(false);
      }
    };

    document.addEventListener('visibilitychange', visibilityHandler);

    // Cleanup
    return () => {
      if (proximityHandler) {
        window.removeEventListener('deviceproximity', proximityHandler);
      }
      if (deviceMotionHandler) {
        window.removeEventListener('devicemotion', deviceMotionHandler);
      }
      document.removeEventListener('visibilitychange', visibilityHandler);
      
      if (proximityTimeoutRef.current) {
        clearTimeout(proximityTimeoutRef.current);
      }
      
      releaseWakeLock();
      setIsProximityActive(false);
      setIsScreenDimmed(false);
    };
  }, [proximitySupported, isCallActive, deviceOrientation]);

  // Handle proximity state changes
  const handleProximityChange = useCallback((isNear) => {
    // Clear any pending timeout
    if (proximityTimeoutRef.current) {
      clearTimeout(proximityTimeoutRef.current);
    }

    // Debounce proximity changes to avoid flickering
    proximityTimeoutRef.current = setTimeout(() => {
      console.log(`📱 Proximity ${isNear ? 'NEAR' : 'FAR'}`);
      
      setIsProximityActive(isNear);
      
      if (isNear) {
        enableProximityMode();
      } else {
        disableProximityMode();
      }
    }, 300); // 300ms debounce
  }, []);

  // Enable proximity mode (screen dim, earpiece audio)
  const enableProximityMode = useCallback(async () => {
    console.log('📱 Enabling proximity mode...');
    
    try {
      // 1. Dim the screen
      setIsScreenDimmed(true);
      document.body.classList.add('proximity-active');
      
      // 2. Request wake lock to prevent screen from turning off completely
      // (but allow dimming)
      if ('wakeLock' in navigator) {
        try {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
          console.log('📱 Wake lock acquired');
        } catch (error) {
          console.warn('⚠️ Wake lock failed:', error);
        }
      }
      
      // 3. Switch to earpiece audio on mobile
      if ('mediaDevices' in navigator && 'setSinkId' in HTMLAudioElement.prototype) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const earpiece = devices.find(device => 
            device.kind === 'audiooutput' && 
            (device.label.toLowerCase().includes('earpiece') || 
             device.label.toLowerCase().includes('receiver'))
          );
          
          if (earpiece) {
            // This would need to be called on the audio element playing remote stream
            console.log('📱 Switching to earpiece audio');
            // Audio element switching would be handled by the component using this hook
          }
        } catch (error) {
          console.warn('⚠️ Audio device switching failed:', error);
        }
      }
      
      // 4. Prevent accidental touches
      document.body.style.pointerEvents = 'none';
      
      // 5. Reduce CPU usage
      if (window.requestIdleCallback) {
        window.requestIdleCallback(() => {
          // Reduce animation and unnecessary processing
          document.body.classList.add('low-power-mode');
        });
      }
      
    } catch (error) {
      console.error('❌ Error enabling proximity mode:', error);
    }
  }, []);

  // Disable proximity mode (restore normal state)
  const disableProximityMode = useCallback(() => {
    console.log('📱 Disabling proximity mode...');
    
    try {
      // 1. Restore screen brightness
      setIsScreenDimmed(false);
      document.body.classList.remove('proximity-active');
      
      // 2. Release wake lock
      releaseWakeLock();
      
      // 3. Switch back to speaker audio
      // This would be handled by the component using this hook
      
      // 4. Re-enable touches
      document.body.style.pointerEvents = '';
      
      // 5. Restore normal CPU usage
      document.body.classList.remove('low-power-mode');
      
    } catch (error) {
      console.error('❌ Error disabling proximity mode:', error);
    }
  }, []);

  // Release wake lock
  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
      console.log('📱 Wake lock released');
    }
  }, []);

  // Force proximity mode on/off (for testing or manual control)
  const setProximityMode = useCallback((enabled) => {
    handleProximityChange(enabled);
  }, [handleProximityChange]);

  // Get proximity sensor status
  const getProximityStatus = useCallback(() => {
    return {
      supported: proximitySupported,
      active: isProximityActive,
      screenDimmed: isScreenDimmed,
      orientation: deviceOrientation,
      hasWakeLock: !!wakeLockRef.current
    };
  }, [proximitySupported, isProximityActive, isScreenDimmed, deviceOrientation]);

  // Check if device is in call position (portrait + proximity)
  const isInCallPosition = isProximityActive && deviceOrientation === 'portrait';

  // Auto-enable proximity detection based on device capabilities
  const autoEnableProximity = useCallback(() => {
    if (!proximitySupported) {
      console.log('📱 Auto-enabling basic proximity fallbacks...');
      
      // Enable basic mobile optimizations even without proximity sensor
      if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
        document.body.classList.add('mobile-call-mode');
        
        // Listen for touch events to simulate proximity
        let touchTimer = null;
        
        const handleTouch = () => {
          // Clear previous timer
          if (touchTimer) clearTimeout(touchTimer);
          
          // Assume proximity after 30 seconds of no touch (during call)
          touchTimer = setTimeout(() => {
            if (isCallActive) {
              handleProximityChange(true);
            }
          }, 30000);
        };
        
        document.addEventListener('touchstart', handleTouch);
        document.addEventListener('touchmove', handleTouch);
        
        return () => {
          document.removeEventListener('touchstart', handleTouch);
          document.removeEventListener('touchmove', handleTouch);
          if (touchTimer) clearTimeout(touchTimer);
        };
      }
    }
  }, [proximitySupported, isCallActive, handleProximityChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      releaseWakeLock();
      document.body.classList.remove('proximity-active', 'low-power-mode', 'mobile-call-mode');
      document.body.style.pointerEvents = '';
      
      if (proximityTimeoutRef.current) {
        clearTimeout(proximityTimeoutRef.current);
      }
      if (orientationTimeoutRef.current) {
        clearTimeout(orientationTimeoutRef.current);
      }
    };
  }, [releaseWakeLock]);

  return {
    // States
    isProximityActive,
    isScreenDimmed,
    proximitySupported,
    deviceOrientation,
    isInCallPosition,
    
    // Actions
    setProximityMode,
    enableProximityMode,
    disableProximityMode,
    autoEnableProximity,
    
    // Utilities
    getProximityStatus
  };
};

export default useProximity;
