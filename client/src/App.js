// 📁 File Path: voice-call-system/client/src/App.js

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import DoctorVoiceCall from './components/DoctorVoiceCall';
import PatientVoiceCall from './components/PatientVoiceCall';
import VoiceService from './services/voiceService';
import './styles/global.css';

// Test Dashboard Component
const TestDashboard = () => {
  const [users, setUsers] = useState(null);
  const [sessions, setSessions] = useState(null);
  const [healthStatus, setHealthStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load health status
      const health = await VoiceService.healthCheck();
      setHealthStatus(health);

      // Load users
      const userData = await VoiceService.getUsers();
      setUsers(userData);

      // Load sessions
      const sessionData = await VoiceService.getAllSessions();
      setSessions(sessionData);

      // Auto-select first available patient and doctor
      if (userData.patients.length > 0) {
        setSelectedPatient(userData.patients[0].id);
      }
      if (userData.doctors.length > 0) {
        setSelectedDoctor(userData.doctors[0].id);
      }
      if (userData.appointments.length > 0) {
        setSelectedAppointment(userData.appointments[0].id);
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createTestSession = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await VoiceService.testDatabaseSession();
      
      // Show the URLs in the UI
      alert(`Test Session Created!\n\nDoctor URL: ${result.urls.doctor}\nPatient URL: ${result.urls.patient}\n\nOpen these URLs in separate browser tabs to test.`);
      
      // Refresh sessions list
      const sessionData = await VoiceService.getAllSessions();
      setSessions(sessionData);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createCustomSession = async () => {
    if (!selectedPatient || !selectedDoctor) {
      setError('Please select both patient and doctor');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await VoiceService.createSession(
        selectedPatient,
        selectedDoctor,
        selectedAppointment || null
      );
      
      // Show the URLs in the UI
      alert(`Custom Session Created!\n\nSession ID: ${result.sessionId}\n\nDoctor URL: ${result.doctorUrl}\nPatient URL: ${result.patientUrl}\n\nOpen these URLs in separate browser tabs to test.`);
      
      // Refresh sessions list
      const sessionData = await VoiceService.getAllSessions();
      setSessions(sessionData);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createFromAppointment = async () => {
    if (!selectedAppointment) {
      setError('Please select an appointment');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await VoiceService.createFromAppointment(selectedAppointment);
      
      // Show the URLs in the UI
      alert(`Appointment Session Created!\n\nSession ID: ${result.sessionId}\n\nDoctor URL: ${result.doctorUrl}\nPatient URL: ${result.patientUrl}\n\nAppointment: ${VoiceService.formatPersianDate(result.appointmentInfo.date)} at ${result.appointmentInfo.time}`);
      
      // Refresh sessions list
      const sessionData = await VoiceService.getAllSessions();
      setSessions(sessionData);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="test-dashboard">
      <div className="dashboard-header">
        <h1>🎙️ Voice Call System - Test Dashboard</h1>
        <button onClick={loadDashboardData} className="refresh-btn">
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="error-banner">
          ❌ {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {loading && (
        <div className="loading-banner">
          <div className="loading-spinner"></div>
          Loading...
        </div>
      )}

      {/* Health Status */}
      {healthStatus && (
        <div className="status-card">
          <h3>📊 System Status</h3>
          <div className="status-grid">
            <div className="status-item">
              <span>Status:</span>
              <span className="status-healthy">✅ {healthStatus.status}</span>
            </div>
            <div className="status-item">
              <span>Active Sessions:</span>
              <span>{healthStatus.stats.activeSessions}</span>
            </div>
            <div className="status-item">
              <span>Connected Users:</span>
              <span>{healthStatus.stats.connectedUsers}</span>
            </div>
            <div className="status-item">
              <span>Active Rooms:</span>
              <span>{healthStatus.stats.activeRooms}</span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Test */}
      <div className="action-card">
        <h3>🧪 Quick Test</h3>
        <p>Create a test session with the first available patient and doctor from the database.</p>
        <button 
          onClick={createTestSession} 
          className="primary-btn"
          disabled={loading}
        >
          🚀 Create Test Session
        </button>
      </div>

      {/* Custom Session Creation */}
      <div className="action-card">
        <h3>🎯 Custom Session</h3>
        
        <div className="form-group">
          <label>Select Patient:</label>
          <select 
            value={selectedPatient} 
            onChange={(e) => setSelectedPatient(e.target.value)}
            disabled={!users || users.patients.length === 0}
          >
            <option value="">-- Select Patient --</option>
            {users?.patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.name} - {patient.phone} ({patient.age} years, {patient.sex})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Select Doctor:</label>
          <select 
            value={selectedDoctor} 
            onChange={(e) => setSelectedDoctor(e.target.value)}
            disabled={!users || users.doctors.length === 0}
          >
            <option value="">-- Select Doctor --</option>
            {users?.doctors.map(doctor => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.name} - {doctor.specialization} ({doctor.experience} years)
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Select Appointment (Optional):</label>
          <select 
            value={selectedAppointment} 
            onChange={(e) => setSelectedAppointment(e.target.value)}
            disabled={!users || users.appointments.length === 0}
          >
            <option value="">-- No Appointment --</option>
            {users?.appointments.map(appointment => (
              <option key={appointment.id} value={appointment.id}>
                {VoiceService.formatPersianDate(appointment.date)} at {appointment.time} - Status: {appointment.status}
              </option>
            ))}
          </select>
        </div>

        <div className="button-group">
          <button 
            onClick={createCustomSession} 
            className="primary-btn"
            disabled={loading || !selectedPatient || !selectedDoctor}
          >
            👥 Create Custom Session
          </button>
          
          <button 
            onClick={createFromAppointment} 
            className="secondary-btn"
            disabled={loading || !selectedAppointment}
          >
            📅 Create from Appointment
          </button>
        </div>
      </div>

      {/* Database Stats */}
      {users && (
        <div className="stats-card">
          <h3>📊 Database Statistics</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-number">{users.stats.patients}</div>
              <div className="stat-label">Patients</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{users.stats.doctors}</div>
              <div className="stat-label">Doctors</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{users.stats.appointments}</div>
              <div className="stat-label">Appointments</div>
            </div>
          </div>
        </div>
      )}

      {/* Active Sessions */}
      {sessions && sessions.sessions.length > 0 && (
        <div className="sessions-card">
          <h3>🎙️ Active Sessions ({sessions.totalSessions})</h3>
          <div className="sessions-list">
            {sessions.sessions.map(session => (
              <div key={session.sessionId} className="session-item">
                <div className="session-info">
                  <div className="session-id">ID: {session.sessionId}</div>
                  <div className="session-users">
                    👨‍⚕️ {session.doctorName} ↔ 👤 {session.patientName}
                  </div>
                  <div className="session-meta">
                    Status: {session.status} | 
                    Active: {session.isActive ? '✅' : '❌'} | 
                    Appointment: {session.hasAppointment ? '✅' : '❌'}
                  </div>
                  <div className="session-time">
                    Created: {new Date(session.createdAt).toLocaleString('fa-IR')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="instructions-card">
        <h3>📋 Testing Instructions</h3>
        <ol>
          <li>Create a session using any of the methods above</li>
          <li>Copy the Doctor URL and open it in one browser tab</li>
          <li>Copy the Patient URL and open it in another browser tab (or incognito mode)</li>
          <li>Allow microphone access in both tabs when prompted</li>
          <li>Doctor should start the call, Patient should answer</li>
          <li>Test voice communication and prescription writing features</li>
        </ol>
        
        <div className="features-list">
          <h4>✅ Available Features:</h4>
          <ul>
            <li>Real database patient information display</li>
            <li>Doctor specialization and experience data</li>
            <li>WebRTC voice communication</li>
            <li>Real-time prescription writing</li>
            <li>Call quality monitoring</li>
            <li>Mobile-optimized interface</li>
            <li>Proximity sensor support</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route 
            path="/voice/doctor/:sessionId" 
            element={<DoctorVoiceCall />} 
          />
          <Route 
            path="/voice/patient/:sessionId" 
            element={<PatientVoiceCall />} 
          />
          <Route 
            path="/" 
            element={<TestDashboard />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;