// 📁 File Path: voice-call-system/client/src/components/PatientInfo.js

import React from 'react';

const PatientInfo = ({ patientData, isCallActive }) => {
  if (!patientData) {
    return (
      <div className="patient-info-container">
        <div className="info-loading">
          <div className="loading-spinner small"></div>
          <p>در حال بارگذاری اطلاعات بیمار...</p>
        </div>
      </div>
    );
  }

  // Extract data directly from patientData (updated for real database structure)
  const {
    name = 'نامشخص',
    age = 'نامشخص',
    sex = 'نامشخص',
    nationalId = 'نامشخص',
    phone = 'نامشخص',
    bloodType = 'نامشخص',
    allergies = 'بدون حساسیت',
    medications = 'بدون دارو',
    medicalHistory = 'بدون سابقه پزشکی',
    chronicDiseases = 'ندارد',
    emergencyContact = 'نامشخص'
  } = patientData;

  const formatPhoneNumber = (phoneNumber) => {
    if (!phoneNumber || phoneNumber === 'نامشخص') return 'نامشخص';
    
    // Format Iranian phone numbers
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.startsWith('98')) {
      return cleaned.replace(/^98(\d{3})(\d{3})(\d{4})/, '+98 $1 $2 $3');
    } else if (cleaned.startsWith('09')) {
      return cleaned.replace(/^(\d{4})(\d{3})(\d{4})/, '$1 $2 $3');
    }
    return phoneNumber;
  };

  const getBloodTypeColor = (type) => {
    const colors = {
      'A+': '#EF4444',
      'A-': '#DC2626',
      'B+': '#3B82F6',
      'B-': '#2563EB',
      'AB+': '#8B5CF6',
      'AB-': '#7C3AED',
      'O+': '#10B981',
      'O-': '#059669'
    };
    return colors[type] || '#6B7280';
  };

  const getSexDisplay = (sex) => {
    if (sex === 'male') return 'مرد';
    if (sex === 'female') return 'زن';
    return 'نامشخص';
  };

  return (
    <div className="patient-info-container">
      {/* Basic Information */}
      <div className="info-section">
        <h4 className="section-title">اطلاعات اولیه</h4>
        
        <div className="info-item">
          <span className="info-label">نام:</span>
          <span className="info-value">{name}</span>
        </div>
        
        <div className="info-item">
          <span className="info-label">سن:</span>
          <span className="info-value">
            {age !== 'نامشخص' ? `${age} سال` : age}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">جنسیت:</span>
          <span className="info-value">{getSexDisplay(sex)}</span>
        </div>
        
        <div className="info-item">
          <span className="info-label">تلفن:</span>
          <span className="info-value phone-number">
            {formatPhoneNumber(phone)}
          </span>
        </div>

        {nationalId !== 'نامشخص' && (
          <div className="info-item">
            <span className="info-label">کد ملی:</span>
            <span className="info-value">{nationalId}</span>
          </div>
        )}
        
        {bloodType !== 'نامشخص' && (
          <div className="info-item">
            <span className="info-label">گروه خون:</span>
            <span 
              className="info-value blood-type"
              style={{ color: getBloodTypeColor(bloodType) }}
            >
              {bloodType}
            </span>
          </div>
        )}
      </div>

      {/* Medical Information */}
      <div className="info-section">
        <h4 className="section-title">اطلاعات پزشکی</h4>
        
        <div className="info-item medical-item">
          <span className="info-label">حساسیت‌ها:</span>
          <div className="info-value medical-text">
            {allergies === 'بدون حساسیت' ? (
              <span className="no-data">بدون حساسیت</span>
            ) : (
              <span className="has-data">{allergies}</span>
            )}
          </div>
        </div>
        
        <div className="info-item medical-item">
          <span className="info-label">داروهای مصرفی:</span>
          <div className="info-value medical-text">
            {medications === 'بدون دارو' ? (
              <span className="no-data">بدون دارو</span>
            ) : (
              <span className="has-data">{medications}</span>
            )}
          </div>
        </div>

        <div className="info-item medical-item">
          <span className="info-label">بیماری‌های مزمن:</span>
          <div className="info-value medical-text">
            {chronicDiseases === 'ندارد' ? (
              <span className="no-data">ندارد</span>
            ) : (
              <span className="has-data">{chronicDiseases}</span>
            )}
          </div>
        </div>
        
        <div className="info-item medical-item">
          <span className="info-label">سابقه پزشکی:</span>
          <div className="info-value medical-text">
            {medicalHistory === 'بدون سابقه پزشکی خاص' ? (
              <span className="no-data">بدون سابقه</span>
            ) : (
              <span className="has-data">{medicalHistory}</span>
            )}
          </div>
        </div>

        {emergencyContact !== 'نامشخص' && (
          <div className="info-item medical-item">
            <span className="info-label">تماس اضطراری:</span>
            <div className="info-value medical-text">
              <span className="has-data">{formatPhoneNumber(emergencyContact)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Call Status Indicator */}
      {isCallActive && (
        <div className="info-section call-status-section">
          <div className="call-status-indicator">
            <div className="status-dot active"></div>
            <span>در تماس با بیمار</span>
          </div>
        </div>
      )}

      {/* Emergency Notice */}
      {(allergies !== 'بدون حساسیت' || medications !== 'بدون دارو' || chronicDiseases !== 'ندارد') && (
        <div className="info-section emergency-section">
          <div className="emergency-notice">
            <span className="emergency-icon">⚠️</span>
            <span className="emergency-text">
              توجه: بیمار دارای حساسیت، دارو یا بیماری مزمن می‌باشد
            </span>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="info-section quick-actions">
        <h4 className="section-title">عملیات سریع</h4>
        
        <div className="action-buttons">
          <button 
            className="action-btn"
            onClick={() => {
              if (navigator.clipboard && phone !== 'نامشخص') {
                navigator.clipboard.writeText(phone);
              }
            }}
            disabled={phone === 'نامشخص'}
            title="کپی شماره تلفن"
          >
            📋 کپی تلفن
          </button>

          {emergencyContact !== 'نامشخص' && (
            <button 
              className="action-btn"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(emergencyContact);
                }
              }}
              title="کپی تماس اضطراری"
            >
              🚨 کپی اضطراری
            </button>
          )}
          
          <button 
            className="action-btn"
            onClick={() => {
              const patientInfo = `بیمار: ${name}\nسن: ${age} سال\nجنسیت: ${getSexDisplay(sex)}\nگروه خون: ${bloodType}\nحساسیت: ${allergies}\nداروها: ${medications}\nبیماری مزمن: ${chronicDiseases}`;
              if (navigator.clipboard) {
                navigator.clipboard.writeText(patientInfo);
              }
            }}
            title="کپی اطلاعات بیمار"
          >
            📄 کپی اطلاعات
          </button>
        </div>
      </div>

      {/* Last Updated */}
      <div className="info-footer">
        <small className="update-time">
          آخرین بروزرسانی: {new Date().toLocaleDateString('fa-IR')}
        </small>
      </div>
    </div>
  );
};

export default PatientInfo;