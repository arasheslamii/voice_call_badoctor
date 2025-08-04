// 📁 File Path: voice-call-system/client/src/services/voiceService.js

const VoiceService = {
  // API base URL
  baseURL: 'http://localhost:5003/api/voice',

  // Validate session ID format
  validateSessionId: (sessionId) => {
    if (!sessionId || typeof sessionId !== 'string') {
      return false;
    }
    // Check if it matches the expected format: voice_timestamp_randomstring
    return /^voice_\d+_[a-zA-Z0-9]+$/.test(sessionId);
  },

  // Create session with patient and doctor IDs
  createSession: async (patientId, doctorId, appointmentId = null) => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/create-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId,
          doctorId,
          appointmentId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create session');
      }

      const data = await response.json();
      console.log('✅ Voice session created:', data.sessionId);
      return data;
    } catch (error) {
      console.error('❌ Error creating voice session:', error);
      throw error;
    }
  },

  // Create session from appointment ID
  createFromAppointment: async (appointmentId) => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/create-from-appointment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          appointmentId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create session from appointment');
      }

      const data = await response.json();
      console.log('✅ Voice session created from appointment:', data.sessionId);
      return data;
    } catch (error) {
      console.error('❌ Error creating session from appointment:', error);
      throw error;
    }
  },

  // Get session details
  getSession: async (sessionId) => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/session/${sessionId}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Session not found');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching session:', error);
      throw error;
    }
  },

  // Get all active sessions (for debugging)
  getAllSessions: async () => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/sessions`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch sessions');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching sessions:', error);
      throw error;
    }
  },

  // Get database users (for debugging)
  getUsers: async () => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/users`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching users:', error);
      throw error;
    }
  },

  // Test database connection
  testDatabaseSession: async () => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/test-session`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Database test failed');
      }

      const data = await response.json();
      console.log('✅ Database test successful:', data);
      return data;
    } catch (error) {
      console.error('❌ Database test failed:', error);
      throw error;
    }
  },

  // Health check
  healthCheck: async () => {
    try {
      const response = await fetch(`${VoiceService.baseURL}/health`);
      
      if (!response.ok) {
        throw new Error('Health check failed');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Health check failed:', error);
      throw error;
    }
  },

  // Parse session data for components
  parseSessionData: (response) => {
    try {
      if (!response || !response.success || !response.session) {
        return null;
      }

      const session = response.session;
      
      return {
        sessionId: session.sessionId,
        roomName: session.roomName,
        patientId: session.patientId,
        doctorId: session.doctorId,
        appointmentId: session.appointmentId,
        patientName: session.patientName,
        doctorName: session.doctorName,
        patientInfo: {
          id: session.patientInfo?.id || session.patientId,
          name: session.patientInfo?.name || session.patientName,
          age: session.patientInfo?.age || 'نامشخص',
          sex: session.patientInfo?.sex || 'نامشخص',
          nationalId: session.patientInfo?.nationalId || 'نامشخص',
          phone: session.patientInfo?.phone || 'نامشخص',
          bloodType: session.patientInfo?.bloodType || 'نامشخص',
          allergies: session.patientInfo?.allergies || 'بدون حساسیت',
          medications: session.patientInfo?.medications || 'بدون دارو',
          medicalHistory: session.patientInfo?.medicalHistory || 'بدون سابقه پزشکی',
          chronicDiseases: session.patientInfo?.chronicDiseases || 'ندارد',
          emergencyContact: session.patientInfo?.emergencyContact || 'نامشخص'
        },
        doctorInfo: {
          id: session.doctorInfo?.id || session.doctorId,
          name: session.doctorInfo?.name || session.doctorName,
          info: {
            specialization: session.doctorInfo?.info?.specialization || 'عمومی',
            experience: session.doctorInfo?.info?.experience || 'نامشخص',
            medicalLicense: session.doctorInfo?.info?.medicalLicense || 'نامشخص',
            officeAddress: session.doctorInfo?.info?.officeAddress || 'نامشخص',
            clinicPhone: session.doctorInfo?.info?.clinicPhone || 'نامشخص',
            email: session.doctorInfo?.info?.email || 'نامشخص'
          }
        },
        appointmentData: session.appointmentData ? {
          date: session.appointmentData.date,
          time: session.appointmentData.time,
          patientInputText: session.appointmentData.patientInputText,
          status: session.appointmentData.status,
          amountPaid: session.appointmentData.amountPaid
        } : null,
        createdAt: session.createdAt,
        isActive: session.isActive,
        status: session.status
      };
    } catch (error) {
      console.error('❌ Error parsing session data:', error);
      return null;
    }
  },

  // Format patient data for display
  formatPatientData: (patientInfo) => {
    if (!patientInfo) return null;

    return {
      name: patientInfo.name || 'نامشخص',
      age: patientInfo.age || 'نامشخص',
      sex: patientInfo.sex || 'نامشخص',
      nationalId: patientInfo.nationalId || 'نامشخص',
      phone: patientInfo.phone || 'نامشخص',
      bloodType: patientInfo.bloodType || 'نامشخص',
      allergies: patientInfo.allergies || 'بدون حساسیت',
      medications: patientInfo.medications || 'بدون دارو',
      medicalHistory: patientInfo.medicalHistory || 'بدون سابقه پزشکی',
      chronicDiseases: patientInfo.chronicDiseases || 'ندارد',
      emergencyContact: patientInfo.emergencyContact || 'نامشخص'
    };
  },

  // Format doctor data for display
  formatDoctorData: (doctorInfo) => {
    if (!doctorInfo) return null;

    return {
      name: doctorInfo.name || 'دکتر',
      specialization: doctorInfo.info?.specialization || 'عمومی',
      experience: doctorInfo.info?.experience || 'نامشخص',
      medicalLicense: doctorInfo.info?.medicalLicense || 'نامشخص',
      officeAddress: doctorInfo.info?.officeAddress || 'نامشخص',
      clinicPhone: doctorInfo.info?.clinicPhone || 'نامشخص',
      email: doctorInfo.info?.email || 'نامشخص'
    };
  },

  // Get call quality information
  getQualityInfo: (quality) => {
    const qualityMap = {
      'excellent': { text: 'عالی', color: '#10B981', icon: '📶' },
      'good': { text: 'خوب', color: '#3B82F6', icon: '📶' },
      'fair': { text: 'متوسط', color: '#F59E0B', icon: '📶' },
      'poor': { text: 'ضعیف', color: '#EF4444', icon: '📶' }
    };
    
    return qualityMap[quality] || qualityMap['good'];
  },

  // Format phone number for display
  formatPhoneNumber: (phoneNumber) => {
    if (!phoneNumber || phoneNumber === 'نامشخص') return 'نامشخص';
    
    // Format Iranian phone numbers
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.startsWith('98')) {
      return cleaned.replace(/^98(\d{3})(\d{3})(\d{4})/, '+98 $1 $2 $3');
    } else if (cleaned.startsWith('09')) {
      return cleaned.replace(/^(\d{4})(\d{3})(\d{4})/, '$1 $2 $3');
    }
    return phoneNumber;
  },

  // Format Persian date
  formatPersianDate: (date) => {
    if (!date) return 'نامشخص';
    
    try {
      const d = new Date(date);
      return d.toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'نامشخص';
    }
  },

  // Format Persian time
  formatPersianTime: (time) => {
    if (!time) return 'نامشخص';
    
    // If time is in HH:MM format
    if (typeof time === 'string' && time.includes(':')) {
      return time;
    }
    
    try {
      const d = new Date(time);
      return d.toLocaleTimeString('fa-IR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'نامشخص';
    }
  },

  // Validate required fields for session creation
  validateSessionData: (data) => {
    const errors = [];
    
    if (!data.patientId) {
      errors.push('شناسه بیمار الزامی است');
    }
    
    if (!data.doctorId) {
      errors.push('شناسه پزشک الزامی است');
    }
    
    // Validate ObjectId format (24 characters, hexadecimal)
    const objectIdRegex = /^[0-9a-fA-F]{24}$/;
    
    if (data.patientId && !objectIdRegex.test(data.patientId)) {
      errors.push('فرمت شناسه بیمار نامعتبر است');
    }
    
    if (data.doctorId && !objectIdRegex.test(data.doctorId)) {
      errors.push('فرمت شناسه پزشک نامعتبر است');
    }
    
    if (data.appointmentId && !objectIdRegex.test(data.appointmentId)) {
      errors.push('فرمت شناسه قرار ملاقات نامعتبر است');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // Helper to create session URL
  createSessionURL: (baseURL, userType, sessionId) => {
    return `${baseURL}/voice/${userType}/${sessionId}`;
  },

  // Extract user info for logging
  getUserInfo: (sessionData, userType) => {
    if (!sessionData) return null;
    
    if (userType === 'patient') {
      return {
        id: sessionData.patientId,
        name: sessionData.patientName,
        info: sessionData.patientInfo
      };
    } else if (userType === 'doctor') {
      return {
        id: sessionData.doctorId,
        name: sessionData.doctorName,
        info: sessionData.doctorInfo
      };
    }
    
    return null;
  },

  // Generate session summary for logging
  generateSessionSummary: (sessionData) => {
    if (!sessionData) return 'No session data';
    
    const summary = [
      `Session: ${sessionData.sessionId}`,
      `Patient: ${sessionData.patientName} (${sessionData.patientId})`,
      `Doctor: ${sessionData.doctorName} (${sessionData.doctorId})`
    ];
    
    if (sessionData.appointmentData) {
      summary.push(`Appointment: ${VoiceService.formatPersianDate(sessionData.appointmentData.date)} at ${sessionData.appointmentData.time}`);
    }
    
    return summary.join('\n');
  },

  // Check if session has real patient data (not mock)
  hasRealPatientData: (sessionData) => {
    if (!sessionData || !sessionData.patientInfo) return false;
    
    // Check if any critical field has real data (not default mock values)
    const patientInfo = sessionData.patientInfo;
    
    return (
      patientInfo.name !== 'بیمار تست' &&
      patientInfo.phone !== '09123456789' &&
      patientInfo.age !== '30'
    );
  },

  // Log session creation for debugging
  logSessionCreation: (sessionData, urls) => {
    console.log('\n🎙️ ═══════════════════════════════════════');
    console.log('📞 VOICE CALL SESSION CREATED');
    console.log('🆔 Session ID:', sessionData.sessionId);
    console.log('👨‍⚕️ Doctor:', sessionData.doctorName);
    console.log('👤 Patient:', sessionData.patientName);
    
    if (sessionData.appointmentData) {
      console.log('📅 Appointment:', 
        VoiceService.formatPersianDate(sessionData.appointmentData.date), 
        'at', 
        sessionData.appointmentData.time
      );
    }
    
    console.log('\n🔗 ACCESS LINKS:');
    console.log('👨‍⚕️ Doctor:', urls.doctor);
    console.log('👤 Patient:', urls.patient);
    
    if (VoiceService.hasRealPatientData(sessionData)) {
      console.log('\n✅ Using REAL database patient data');
      console.log('📋 Patient Info:');
      console.log('   Age:', sessionData.patientInfo.age);
      console.log('   Sex:', sessionData.patientInfo.sex);
      console.log('   Phone:', VoiceService.formatPhoneNumber(sessionData.patientInfo.phone));
      if (sessionData.patientInfo.allergies !== 'بدون حساسیت') {
        console.log('   ⚠️  Allergies:', sessionData.patientInfo.allergies);
      }
      if (sessionData.patientInfo.medications !== 'بدون دارو') {
        console.log('   💊 Medications:', sessionData.patientInfo.medications);
      }
    } else {
      console.log('\n🧪 Using TEST/MOCK data');
    }
    
    console.log('═══════════════════════════════════════\n');
  }
};

export default VoiceService;