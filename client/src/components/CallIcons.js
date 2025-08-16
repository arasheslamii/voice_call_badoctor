import React from 'react';

// iPhone-style call icons as SVG components
export const CallIcons = {
  // Phone answer/call icon
  Phone: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        fill={color}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // Phone decline/end call icon (rotated phone)
  PhoneOff: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
      style={{ transform: 'rotate(135deg)' }}
    >
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        fill={color}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // Microphone icon
  Mic: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <path
        d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
        fill={color}
      />
      <path
        d="M19 10v2a7 7 0 0 1-14 0v-2"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <line 
        x1="12" 
        y1="19" 
        x2="12" 
        y2="23" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <line 
        x1="8" 
        y1="23" 
        x2="16" 
        y2="23" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </svg>
  ),

  // Microphone muted icon
  MicOff: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <line 
        x1="1" 
        y1="1" 
        x2="23" 
        y2="23" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <path
        d="M9 9v3a3 3 0 0 0 5.12 2.12l1.27-1.27A3 3 0 0 0 15 12V4a3 3 0 0 0-3-3 3 3 0 0 0-3 3v5l-2-2"
        fill={color}
      />
      <path
        d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <line 
        x1="12" 
        y1="19" 
        x2="12" 
        y2="23" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <line 
        x1="8" 
        y1="23" 
        x2="16" 
        y2="23" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </svg>
  ),

  // User/Person icon
  User: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <path
        d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle 
        cx="12" 
        cy="7" 
        r="4" 
        stroke={color} 
        strokeWidth="2" 
        fill={color}
        fillOpacity="0.8"
      />
    </svg>
  ),

  // Doctor icon
  Doctor: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <circle 
        cx="12" 
        cy="7" 
        r="4" 
        stroke={color} 
        strokeWidth="2" 
        fill={color}
        fillOpacity="0.8"
      />
      <path
        d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M12 14v6M9 17h6"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // Prescription/Notes icon
  Prescription: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <path
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={color}
        fillOpacity="0.1"
      />
      <polyline
        points="14,2 14,8 20,8"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <line 
        x1="16" 
        y1="13" 
        x2="8" 
        y2="13" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <line 
        x1="16" 
        y1="17" 
        x2="8" 
        y2="17" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <polyline
        points="10,9 9,9 8,9"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // Close/X icon
  Close: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <line 
        x1="18" 
        y1="6" 
        x2="6" 
        y2="18" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <line 
        x1="6" 
        y1="6" 
        x2="18" 
        y2="18" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </svg>
  ),

  // Info icon
  Info: ({ size = 24, color = 'currentColor', className = '' }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      className={className}
    >
      <circle 
        cx="12" 
        cy="12" 
        r="10" 
        stroke={color} 
        strokeWidth="2" 
        fill="none"
      />
      <line 
        x1="12" 
        y1="16" 
        x2="12" 
        y2="12" 
        stroke={color} 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle 
        cx="12" 
        cy="8" 
        r="1" 
        fill={color}
      />
    </svg>
  ),

  // Signal/Quality bars
  Signal: ({ size = 24, color = 'currentColor', className = '', quality = 'good' }) => {
    const getBarColor = (index) => {
      const qualityLevels = {
        poor: 1,
        fair: 2, 
        good: 3,
        excellent: 4
      };
      return index <= qualityLevels[quality] ? color : 'rgba(255, 255, 255, 0.3)';
    };

    return (
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        className={className}
      >
        <rect x="2" y="18" width="3" height="4" rx="1" fill={getBarColor(1)} />
        <rect x="7" y="15" width="3" height="7" rx="1" fill={getBarColor(2)} />
        <rect x="12" y="12" width="3" height="10" rx="1" fill={getBarColor(3)} />
        <rect x="17" y="9" width="3" height="13" rx="1" fill={getBarColor(4)} />
      </svg>
    );
  }
};

// Enhanced Control Button Component
export const CallButton = ({ 
  type, 
  onClick, 
  disabled = false, 
  size = 'medium',
  className = '',
  ariaLabel,
  children 
}) => {
  const buttonSizes = {
    small: 50,
    medium: 70,
    large: 80
  };

  const iconSizes = {
    small: 20,
    medium: 24,
    large: 28
  };

  const getButtonContent = () => {
    switch (type) {
      case 'answer':
        return <CallIcons.Phone size={iconSizes[size]} color="white" />;
      case 'decline':
      case 'end':
        return <CallIcons.PhoneOff size={iconSizes[size]} color="white" />;
      case 'mute':
        return <CallIcons.Mic size={iconSizes[size]} color="white" />;
      case 'mute-off':
        return <CallIcons.MicOff size={iconSizes[size]} color="white" />;
      case 'info':
        return <CallIcons.User size={iconSizes[size]} color="white" />;
      case 'prescription':
        return <CallIcons.Prescription size={iconSizes[size]} color="white" />;
      case 'close':
        return <CallIcons.Close size={iconSizes[size]} color="white" />;
      default:
        return children;
    }
  };

  const getButtonClass = () => {
    const baseClass = 'control-button';
    const typeClasses = {
      answer: 'answer-btn',
      decline: 'decline-btn', 
      end: 'end-btn',
      start: 'start-btn',
      mute: 'mute-btn',
      'mute-off': 'mute-btn muted',
      info: 'info-toggle-btn',
      prescription: 'prescription-toggle-btn'
    };
    
    return `${baseClass} ${typeClasses[type] || ''} ${className}`;
  };

  return (
    <button
      className={getButtonClass()}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      style={{
        width: buttonSizes[size],
        height: buttonSizes[size],
        borderRadius: buttonSizes[size] / 2
      }}
    >
      {getButtonContent()}
    </button>
  );
};

// Enhanced User Avatar Component
export const UserAvatar = ({ 
  userType = 'patient', 
  isIncoming = false, 
  size = 'large',
  className = '' 
}) => {
  const avatarSizes = {
    small: 80,
    medium: 120,
    large: 160
  };

  const iconSizes = {
    small: 40,
    medium: 60,
    large: 80
  };

  return (
    <div 
      className={`user-avatar ${isIncoming ? 'incoming-call' : ''} ${className}`}
      style={{
        width: avatarSizes[size],
        height: avatarSizes[size],
        borderRadius: avatarSizes[size] / 2
      }}
    >
      {userType === 'doctor' ? (
        <CallIcons.Doctor size={iconSizes[size]} color="rgba(255, 255, 255, 0.9)" />
      ) : (
        <CallIcons.User size={iconSizes[size]} color="rgba(255, 255, 255, 0.9)" />
      )}
    </div>
  );
};

// Quality Indicator Component
export const CallQuality = ({ quality = 'good', latency = 0, className = '' }) => {
  const getQualityText = (q) => {
    const texts = {
      poor: 'ضعیف',
      fair: 'متوسط', 
      good: 'خوب',
      excellent: 'عالی'
    };
    return texts[q] || 'نامشخص';
  };

  const getQualityColor = (q) => {
    const colors = {
      poor: '#ff3b30',
      fair: '#ff9500',
      good: '#34c759',
      excellent: '#34c759'
    };
    return colors[q] || '#9ca3af';
  };

  return (
    <div className={`call-quality ${className}`}>
      <CallIcons.Signal 
        size={16} 
        quality={quality} 
        color={getQualityColor(quality)}
      />
      <span style={{ color: getQualityColor(quality) }}>
        کیفیت: {getQualityText(quality)}
      </span>
      {latency > 0 && (
        <span className="latency-info">
          • تأخیر: {latency}ms
        </span>
      )}
    </div>
  );
};

export default CallIcons;
