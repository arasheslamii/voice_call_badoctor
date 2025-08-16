// 📁 File Path: voice-call-system/server/server.js

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
origin: [process.env.FRONTEND_URL || "http://localhost:3003", "http://localhost:5003"],
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 30000,
  allowEIO3: true,
  transports: ['websocket', 'polling']
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('dev'));
app.use(cors({
origin: [process.env.FRONTEND_URL || "http://localhost:3003", "http://localhost:5003"],
  credentials: true
}));
app.use(express.json());

// MongoDB connection
const mongoUrl = process.env.MONGO_URI || 'mongodb://admin:%23%4044332910aA%40%23@localhost:27017/teldoctor?authSource=admin';
let db;

MongoClient.connect(mongoUrl)
  .then(client => {
    console.log('✅ Connected to MongoDB for Voice Call System');
    db = client.db('teldoctor');
  })
  .catch(error => {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  });

// Store active voice sessions and connections
const voiceSessions = new Map();
const connectedUsers = new Map();
const roomStates = new Map();

// Generate unique session ID
const generateSessionId = () => {
  return `voice_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Generate room name for voice call
const generateRoomName = (sessionId, doctorId, patientId) => {
  return `voice_${sessionId}_${doctorId}_${patientId}`;
};

// Initialize room state
const initializeRoomState = (roomName) => {
  if (!roomStates.has(roomName)) {
    roomStates.set(roomName, {
      doctor: null,
      patient: null,
      isActive: false,
      callStarted: false,
      createdAt: new Date(),
      lastActivity: new Date(),
      prescription: '',
      callQuality: 'good'
    });
  }
  return roomStates.get(roomName);
};

// Helper function to format patient medical info
const formatPatientMedicalInfo = (patient) => {
  return {
    age: patient.age || 'نامشخص',
    sex: patient.sex === 'male' ? 'مرد' : patient.sex === 'female' ? 'زن' : 'نامشخص',
    nationalId: patient.nationalId || 'نامشخص',
    bloodType: patient.bloodType || 'نامشخص',
    phone: patient.phoneNumber || 'نامشخص',
    allergies: patient.allergies || 'بدون حساسیت',
    medications: patient.medications || 'بدون دارو',
    medicalHistory: patient.medicalHistory || 'بدون سابقه پزشکی خاص',
    chronicDiseases: patient.chronicDiseases || 'ندارد',
    emergencyContact: patient.emergencyContact || 'نامشخص'
  };
};

// Helper function to format doctor info
const formatDoctorInfo = (doctor) => {
  const specializationMap = {
    'dermatology': 'پوست و مو',
    'oncology': 'انکولوژی',
    'ophthalmology': 'چشم پزشکی',
    'cardiology': 'قلب و عروق',
    'neurology': 'مغز و اعصاب',
    'pediatrics': 'کودکان',
    'gynecology': 'زنان و زایمان',
    'orthopedics': 'ارتوپدی',
    'psychiatry': 'روانپزشکی',
    'general': 'عمومی'
  };

  return {
    specialization: specializationMap[doctor.specialization] || doctor.specializedField || 'عمومی',
    experience: doctor.yearsOfExperience || 'نامشخص',
    medicalLicense: doctor.medicalLicense || 'نامشخص',
    officeAddress: doctor.officeAddress || 'نامشخص',
    clinicPhone: doctor.clinicPhone || doctor.phoneNumber || 'نامشخص',
    email: doctor.email || 'نامشخص'
  };
};

// API Routes

// Health check
app.get('/api/voice/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Voice Call System',
    version: '1.0.0',
    stats: {
      activeSessions: voiceSessions.size,
      connectedUsers: connectedUsers.size,
      activeRooms: roomStates.size
    }
  });
});

// Create voice session with appointment data
app.post('/api/voice/create-session', async (req, res) => {
  try {
    const { patientId, doctorId, appointmentId } = req.body;

    if (!patientId || !doctorId) {
      return res.status(400).json({ 
        error: 'Missing required fields: patientId, doctorId' 
      });
    }

    if (!db) {
      return res.status(500).json({ 
        error: 'Database not initialized' 
      });
    }

    // Validate IDs are valid ObjectIds
    let patientObjectId, doctorObjectId, appointmentObjectId;
    try {
      patientObjectId = new ObjectId(patientId);
      doctorObjectId = new ObjectId(doctorId);
      if (appointmentId) {
        appointmentObjectId = new ObjectId(appointmentId);
      }
    } catch (err) {
      return res.status(400).json({ 
        error: 'Invalid ID format' 
      });
    }

    // Fetch patient data
    const patient = await db.collection('users').findOne({ 
      _id: patientObjectId, 
      role: 'patient' 
    });
    
    // Fetch doctor data
    const doctor = await db.collection('users').findOne({ 
      _id: doctorObjectId, 
      role: 'doctor' 
    });

    if (!patient) {
      return res.status(404).json({ 
        error: 'Patient not found or invalid role' 
      });
    }

    if (!doctor) {
      return res.status(404).json({ 
        error: 'Doctor not found or invalid role' 
      });
    }

    // Fetch appointment data if provided
    let appointmentData = null;
    if (appointmentObjectId) {
      appointmentData = await db.collection('appointments').findOne({
        _id: appointmentObjectId,
        patientId: patientObjectId,
        doctorId: doctorObjectId
      });
      
      if (!appointmentData) {
        return res.status(404).json({ 
          error: 'Appointment not found or does not match patient/doctor IDs' 
        });
      }
    }

    // Create voice session
    const sessionId = generateSessionId();
    const roomName = generateRoomName(sessionId, doctorId, patientId);
    
    const patientFullName = `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
    const doctorFullName = `دکتر ${doctor.firstName || ''} ${doctor.lastName || ''}`.trim();
    
    const sessionData = {
      sessionId,
      roomName,
      patientId: patientId,
      doctorId: doctorId,
      appointmentId: appointmentId || null,
      patientName: patientFullName || 'بیمار',
      doctorName: doctorFullName || 'دکتر',
      patientInfo: {
        id: patientId,
        name: patientFullName || 'بیمار',
        ...formatPatientMedicalInfo(patient)
      },
      doctorInfo: {
        id: doctorId,
        name: doctorFullName || 'دکتر',
        info: formatDoctorInfo(doctor)
      },
      appointmentData: appointmentData ? {
        date: appointmentData.date,
        time: appointmentData.time,
        patientInputText: appointmentData.patientInputText,
        status: appointmentData.status,
        amountPaid: appointmentData.amountPaid
      } : null,
      createdAt: new Date(),
      isActive: true,
      status: 'waiting'
    };

    // Store session
    voiceSessions.set(sessionId, sessionData);
    initializeRoomState(roomName);

    // Generate URLs
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3003';
const doctorUrl = `${FRONTEND_URL}/voice/doctor/${sessionId}`;
const patientUrl = `${FRONTEND_URL}/voice/patient/${sessionId}`;

    // Save session to database
    await db.collection('voiceSessions').insertOne({
      ...sessionData,
      doctorUrl,
      patientUrl
    });

    // Log URLs to terminal with beautiful formatting
    console.log('\n🎙️ ═══════════════════════════════════════════════════════════════');
    console.log('📞 VOICE CALL SESSION CREATED SUCCESSFULLY!');
    console.log('🆔 Session ID:', sessionId);
    console.log('👨‍⚕️ Doctor:', sessionData.doctorName);
    console.log('👤 Patient:', sessionData.patientName);
    if (appointmentData) {
      console.log('📅 Appointment:', appointmentData.date.toLocaleDateString('fa-IR'), 'at', appointmentData.time);
    }
    console.log('');
    console.log('🔗 VOICE CALL LINKS:');
    console.log('👨‍⚕️ Doctor URL: ' + doctorUrl);
    console.log('👤 Patient URL: ' + patientUrl);
    console.log('🏠 Room Name:', roomName);
    console.log('═══════════════════════════════════════════════════════════════\n');

    res.json({
      success: true,
      sessionId,
      roomName,
      doctorUrl,
      patientUrl,
      sessionData: {
        patientName: sessionData.patientName,
        doctorName: sessionData.doctorName,
        patientInfo: sessionData.patientInfo,
        doctorInfo: sessionData.doctorInfo,
        appointmentData: sessionData.appointmentData
      }
    });

  } catch (error) {
    console.error('❌ Error creating voice session:', error);
    res.status(500).json({ 
      error: 'Failed to create voice session', 
      details: error.message 
    });
  }
});

// Create session from appointment ID
app.post('/api/voice/create-from-appointment', async (req, res) => {
  try {
    const { appointmentId } = req.body;

    if (!appointmentId) {
      return res.status(400).json({ 
        error: 'Missing required field: appointmentId' 
      });
    }

    if (!db) {
      return res.status(500).json({ 
        error: 'Database not initialized' 
      });
    }

    // Validate appointmentId is valid ObjectId
    let appointmentObjectId;
    try {
      appointmentObjectId = new ObjectId(appointmentId);
    } catch (err) {
      return res.status(400).json({ 
        error: 'Invalid appointment ID format' 
      });
    }

    // Fetch appointment data
    const appointment = await db.collection('appointments').findOne({
      _id: appointmentObjectId
    });

    if (!appointment) {
      return res.status(404).json({ 
        error: 'Appointment not found' 
      });
    }

    // Create session using the appointment's patient and doctor IDs
    const createSessionResponse = await fetch('http://localhost:5003/api/voice/create-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        patientId: appointment.patientId.toString(),
        doctorId: appointment.doctorId.toString(),
        appointmentId: appointmentId
      })
    });

    const createData = await createSessionResponse.json();
    
    if (!createSessionResponse.ok) {
      throw new Error(createData.error || 'Failed to create session');
    }

    res.json({
      success: true,
      message: 'Voice session created from appointment successfully!',
      appointmentInfo: {
        date: appointment.date,
        time: appointment.time,
        status: appointment.status
      },
      ...createData
    });

  } catch (error) {
    console.error('❌ Error creating session from appointment:', error);
    res.status(500).json({ 
      error: 'Failed to create session from appointment', 
      details: error.message 
    });
  }
});

// Get session details
app.get('/api/voice/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = voiceSessions.get(sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const roomState = roomStates.get(session.roomName);
    
    res.json({
      success: true,
      session,
      roomState: roomState || null,
      isActive: session.isActive
    });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

// Test endpoint with real database users
app.get('/api/voice/test-session', async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ 
        error: 'Database not initialized',
        suggestion: 'Check MongoDB connection' 
      });
    }

    // Find real users in database
    const patients = await db.collection('users').find({ role: 'patient' }).limit(5).toArray();
    const doctors = await db.collection('users').find({ role: 'doctor' }).limit(5).toArray();

    if (patients.length === 0 || doctors.length === 0) {
      return res.status(404).json({ 
        error: 'No users found in database',
        found: {
          patients: patients.length,
          doctors: doctors.length
        },
        suggestion: 'Add some users to the database first'
      });
    }

    // Use first available patient and doctor
    const testPatient = patients[0];
    const testDoctor = doctors[0];

    console.log('\n🧪 ═══════════════════════════════════════════════════════════════');
    console.log('🎯 CREATING TEST SESSION WITH REAL DATABASE USERS');
    console.log('👤 Patient:', `${testPatient.firstName} ${testPatient.lastName}`, `(ID: ${testPatient._id})`);
    console.log('👨‍⚕️ Doctor:', `${testDoctor.firstName} ${testDoctor.lastName}`, `(ID: ${testDoctor._id})`);
    console.log('═══════════════════════════════════════════════════════════════\n');

    // Create session using the real user IDs
    const testPatientId = testPatient._id.toString();
    const testDoctorId = testDoctor._id.toString();

    // Find any appointment between these users (optional)
    const appointment = await db.collection('appointments').findOne({
      patientId: testPatient._id,
      doctorId: testDoctor._id
    });

    const sessionData = {
      patientId: testPatientId,
      doctorId: testDoctorId,
      appointmentId: appointment ? appointment._id.toString() : null
    };

    // Create session
    const createResponse = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionData)
    };

    // Manually call our create-session logic
    const sessionId = generateSessionId();
    const roomName = generateRoomName(sessionId, testDoctorId, testPatientId);
    
    const patientFullName = `${testPatient.firstName || ''} ${testPatient.lastName || ''}`.trim();
    const doctorFullName = `دکتر ${testDoctor.firstName || ''} ${testDoctor.lastName || ''}`.trim();
    
    const voiceSessionData = {
      sessionId,
      roomName,
      patientId: testPatientId,
      doctorId: testDoctorId,
      appointmentId: appointment ? appointment._id.toString() : null,
      patientName: patientFullName || 'بیمار',
      doctorName: doctorFullName || 'دکتر',
      patientInfo: {
        id: testPatientId,
        name: patientFullName || 'بیمار',
        ...formatPatientMedicalInfo(testPatient)
      },
      doctorInfo: {
        id: testDoctorId,
        name: doctorFullName || 'دکتر',
        info: formatDoctorInfo(testDoctor)
      },
      appointmentData: appointment ? {
        date: appointment.date,
        time: appointment.time,
        patientInputText: appointment.patientInputText,
        status: appointment.status,
        amountPaid: appointment.amountPaid
      } : null,
      createdAt: new Date(),
      isActive: true,
      status: 'waiting'
    };

    // Store session
    voiceSessions.set(sessionId, voiceSessionData);
    initializeRoomState(roomName);

    // Generate URLs
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3003';
const doctorUrl = `${FRONTEND_URL}/voice/doctor/${sessionId}`;
const patientUrl = `${FRONTEND_URL}/voice/patient/${sessionId}`;

    res.json({
      success: true,
      message: 'Test session created with real database users!',
      sessionId,
      roomName,
      urls: {
        doctor: doctorUrl,
        patient: patientUrl
      },
      realUserData: {
        patient: {
          name: patientFullName,
          phone: testPatient.phoneNumber,
          age: testPatient.age,
          sex: testPatient.sex
        },
        doctor: {
          name: doctorFullName,
          specialization: formatDoctorInfo(testDoctor).specialization,
          experience: testDoctor.yearsOfExperience
        }
      },
      appointmentData: appointment ? {
        date: appointment.date,
        time: appointment.time,
        status: appointment.status
      } : null,
      instructions: [
        'Open Doctor URL in one browser tab',
        'Open Patient URL in another browser tab (or incognito mode)',
        'Allow microphone access in both tabs',
        'Doctor starts call, Patient answers',
        'Test voice communication with real user data'
      ]
    });

  } catch (error) {
    console.error('❌ Database test failed:', error);
    res.status(500).json({ 
      error: 'Database test failed', 
      details: error.message
    });
  }
});

// List all active sessions (for debugging)
app.get('/api/voice/sessions', (req, res) => {
  const sessions = Array.from(voiceSessions.entries()).map(([id, data]) => ({
    sessionId: id,
    patientName: data.patientName,
    doctorName: data.doctorName,
    roomName: data.roomName,
    createdAt: data.createdAt,
    isActive: data.isActive,
    status: data.status,
    hasAppointment: !!data.appointmentData
  }));

  res.json({
    success: true,
    totalSessions: sessions.length,
    sessions
  });
});

// List database users (for debugging)
app.get('/api/voice/users', async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database not initialized' });
    }

    const patients = await db.collection('users').find({ role: 'patient' }).toArray();
    const doctors = await db.collection('users').find({ role: 'doctor' }).toArray();
    const appointments = await db.collection('appointments').find({}).toArray();

    res.json({
      success: true,
      stats: {
        patients: patients.length,
        doctors: doctors.length,
        appointments: appointments.length
      },
      patients: patients.map(p => ({
        id: p._id,
        name: `${p.firstName} ${p.lastName}`,
        phone: p.phoneNumber,
        age: p.age,
        sex: p.sex
      })),
      doctors: doctors.map(d => ({
        id: d._id,
        name: `${d.firstName} ${d.lastName}`,
        specialization: d.specialization,
        experience: d.yearsOfExperience,
        phone: d.phoneNumber
      })),
      appointments: appointments.map(a => ({
        id: a._id,
        patientId: a.patientId,
        doctorId: a.doctorId,
        date: a.date,
        time: a.time,
        status: a.status
      }))
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Socket.IO for real-time voice signaling
io.on('connection', (socket) => {
  console.log('🔌 New voice connection:', socket.id);

  // Join voice room
  socket.on('join-voice-room', (data) => {
    const { sessionId, userType, userId, userName } = data;
    const session = voiceSessions.get(sessionId);
    
    if (!session) {
      socket.emit('error', { message: 'Session not found' });
      return;
    }

    const roomName = session.roomName;
    const roomState = initializeRoomState(roomName);
    
    console.log(`🎙️ ${userType} (${userName}) joining voice room: ${roomName}`);
    
    // Handle existing connections
    const userKey = `${roomName}_${userType}_${userId}`;
    if (connectedUsers.has(userKey)) {
      const existingSocket = connectedUsers.get(userKey);
      const oldSocket = io.sockets.sockets.get(existingSocket);
      if (oldSocket) {
        oldSocket.emit('connection-replaced');
        oldSocket.disconnect(true);
      }
      connectedUsers.delete(userKey);
    }
    
    // Store new connection
    connectedUsers.set(userKey, socket.id);
    socket.userKey = userKey;
    socket.roomName = roomName;
    socket.userType = userType;
    socket.sessionId = sessionId;
    socket.userName = userName;
    
    // Update room state
    roomState[userType] = {
      socketId: socket.id,
      userId,
      userName,
      joinedAt: new Date(),
      isConnected: true
    };
    roomState.lastActivity = new Date();
    
    socket.join(roomName);
    
    // Notify room about user join
    socket.to(roomName).emit('user-joined', {
      userType,
      userId,
      userName,
      socketId: socket.id
    });
    
    // Send room status to the user
    socket.emit('room-status', {
      doctorPresent: roomState.doctor !== null,
      patientPresent: roomState.patient !== null,
      canStartCall: roomState.doctor !== null && roomState.patient !== null,
      sessionData: session
    });
    
    console.log(`✅ ${userType} successfully joined voice room: ${roomName}`);
  });

  // WebRTC signaling
  socket.on('webrtc-offer', (data) => {
    console.log('📤 WebRTC offer from', socket.userType);
    socket.to(socket.roomName).emit('webrtc-offer', data);
  });

  socket.on('webrtc-answer', (data) => {
    console.log('📥 WebRTC answer from', socket.userType);
    socket.to(socket.roomName).emit('webrtc-answer', data);
  });

  socket.on('webrtc-ice-candidate', (data) => {
    socket.to(socket.roomName).emit('webrtc-ice-candidate', data);
  });

  // Call control events
  socket.on('call-started', () => {
    const roomState = roomStates.get(socket.roomName);
    if (roomState) {
      roomState.callStarted = true;
      roomState.callStartTime = new Date();
    }
    socket.to(socket.roomName).emit('call-started', {
      startedBy: socket.userType,
      startTime: new Date()
    });
    console.log(`📞 Call started in room: ${socket.roomName}`);
  });

  socket.on('call-ended', () => {
    const roomState = roomStates.get(socket.roomName);
    if (roomState) {
      roomState.callStarted = false;
      roomState.callEndTime = new Date();
    }
    socket.to(socket.roomName).emit('call-ended', {
      endedBy: socket.userType,
      endTime: new Date()
    });
    console.log(`📞 Call ended in room: ${socket.roomName}`);
  });

  // Prescription handling
  socket.on('prescription-update', (data) => {
    const { prescription } = data;
    const roomState = roomStates.get(socket.roomName);
    if (roomState) {
      roomState.prescription = prescription;
      roomState.lastActivity = new Date();
    }
    socket.to(socket.roomName).emit('prescription-updated', {
      prescription,
      timestamp: new Date(),
      doctorName: socket.userName
    });
    console.log(`📝 Prescription updated in room: ${socket.roomName}`);
  });

  // Call quality reporting
  socket.on('call-quality-report', (data) => {
    const { quality, latency, packetLoss } = data;
    const roomState = roomStates.get(socket.roomName);
    if (roomState) {
      roomState.callQuality = quality;
    }
    socket.to(socket.roomName).emit('call-quality-update', {
      userType: socket.userType,
      quality,
      latency,
      packetLoss
    });
  });

  // Mute/unmute events
  socket.on('audio-toggle', (data) => {
    socket.to(socket.roomName).emit('peer-audio-toggle', {
      userType: socket.userType,
      isMuted: data.isMuted
    });
  });

  // Disconnect handling
  socket.on('disconnect', (reason) => {
    console.log(`🔌 Voice connection disconnected: ${socket.id}, reason: ${reason}`);
    
    if (socket.userKey && socket.roomName) {
      connectedUsers.delete(socket.userKey);
      
      const roomState = roomStates.get(socket.roomName);
      if (roomState && roomState[socket.userType]) {
        roomState[socket.userType] = null;
        roomState.lastActivity = new Date();
      }
      
      socket.to(socket.roomName).emit('user-left', {
        userType: socket.userType,
        userName: socket.userName,
        reason
      });
      
      console.log(`👋 ${socket.userType} left voice room: ${socket.roomName}`);
    }
  });

  socket.on('error', (error) => {
    console.error('❌ Socket error:', error);
  });
});

// Cleanup inactive sessions every 5 minutes
setInterval(() => {
  const now = new Date();
  let cleanedCount = 0;
  
  for (const [sessionId, session] of voiceSessions.entries()) {
    const age = now - new Date(session.createdAt);
    if (age > 30 * 60 * 1000) { // 30 minutes
      voiceSessions.delete(sessionId);
      cleanedCount++;
    }
  }
  
  for (const [roomName, roomState] of roomStates.entries()) {
    const age = now - new Date(roomState.lastActivity);
    if (age > 10 * 60 * 1000) { // 10 minutes
      roomStates.delete(roomName);
      cleanedCount++;
    }
  }
  
  if (cleanedCount > 0) {
    console.log(`🧹 Cleaned up ${cleanedCount} inactive voice sessions`);
  }
}, 5 * 60 * 1000);

// Error handling
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection:', reason);
});

const PORT = process.env.PORT || 5003;
server.listen(PORT, () => {
  console.log('\n🎙️ ═══════════════════════════════════════════════════════════════');
  console.log(`📞 Voice Call System Server running on port ${PORT}`);
console.log(`🌐 Client will run on: ${process.env.FRONTEND_URL || 'http://localhost:3003'}`);
  console.log('');
  console.log('📋 AVAILABLE ENDPOINTS:');
  console.log(`   ❤️  Health: http://localhost:${PORT}/api/voice/health`);
  console.log(`   🧪 DB Test: http://localhost:${PORT}/api/voice/test-session`);
  console.log(`   📞 Create: POST http://localhost:${PORT}/api/voice/create-session`);
  console.log(`   📅 From Appointment: POST http://localhost:${PORT}/api/voice/create-from-appointment`);
  console.log(`   📋 List Sessions: http://localhost:${PORT}/api/voice/sessions`);
  console.log(`   👥 List Users: http://localhost:${PORT}/api/voice/users`);
  console.log('');
  console.log('🎯 TESTING WITH REAL DATABASE:');
  console.log('   1. Visit: http://localhost:5003/api/voice/test-session');
  console.log('   2. Copy the Doctor and Patient URLs from response');
  console.log('   3. Open URLs in separate browser tabs');
  console.log('   4. Allow microphone access and test with real user data');
  console.log('');
  console.log('📊 CREATE SESSION EXAMPLES:');
  console.log('   POST /api/voice/create-session');
  console.log('   Body: { "patientId": "684fe06be8bab65e5abc140a", "doctorId": "684fe197e8bab65e5abc140f" }');
  console.log('');
  console.log('   POST /api/voice/create-from-appointment');
  console.log('   Body: { "appointmentId": "6854e215d82151e04aea5806" }');
  console.log('');
  console.log('🎯 FEATURES:');
  console.log('   ✅ Real Database Integration');
  console.log('   ✅ Patient Medical Information');
  console.log('   ✅ Doctor Specialization Data');
  console.log('   ✅ Appointment-based Sessions');
  console.log('   ✅ WebRTC Voice Communication');
  console.log('   ✅ Real-time Prescription Writing');
  console.log('   ✅ Mobile-Optimized Interface');
  console.log('   ✅ Call Quality Monitoring');
  console.log('═══════════════════════════════════════════════════════════════\n');
});