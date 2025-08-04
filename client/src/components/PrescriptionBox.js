// 📁 File Path: voice-call-system/client/src/components/PrescriptionBox.js

import React, { useState, useEffect, useRef, useCallback } from 'react';

const PrescriptionBox = ({ 
  prescription, 
  onPrescriptionChange, 
  patientName, 
  doctorName, 
  isCallActive 
}) => {
  const [localPrescription, setLocalPrescription] = useState(prescription || '');
  const [lastSaved, setLastSaved] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [showTemplates, setShowTemplates] = useState(false);
  
  const textareaRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const autoSaveDelay = 1000; // 1 second

  // Common prescription templates
  const prescriptionTemplates = [
    {
      name: 'سرماخوردگی',
      content: `تشخیص: سرماخوردگی

دارو‌ها:
• استامینوفن 500mg - هر 6 ساعت - 3 روز
• شربت سرفه - 3 بار در روز - 5 روز

توصیه‌ها:
• استراحت کافی
• نوشیدن مایعات گرم
• مراجعه در صورت تشدید علائم`
    },
    {
      name: 'سردرد',
      content: `تشخیص: سردرد

دارو‌ها:
• ایبوپروفن 400mg - هر 8 ساعت - در صورت نیاز
• استراحت در محیط تاریک

توصیه‌ها:
• کاهش استرس
• خواب منظم
• مراجعه در صورت ادامه سردرد`
    },
    {
      name: 'درد معده',
      content: `تشخیص: درد معده

دارو‌ها:
• امپرازول 20mg - صبح ناشتاق - 7 روز
• آنتاسید - در صورت نیاز

توصیه‌ها:
• پرهیز از غذاهای تند و چرب
• خوردن غذا در ساعات منظم
• مراجعه در صورت تشدید درد`
    }
  ];

  // Update local state when prop changes
  useEffect(() => {
    if (prescription !== localPrescription) {
      setLocalPrescription(prescription);
      updateWordCount(prescription);
    }
  }, [prescription, localPrescription]);

  // Update word count
  const updateWordCount = useCallback((text) => {
    const words = text.trim().split(/\s+/).filter(word => word.length > 0);
    setWordCount(words.length);
  }, []);

  // Handle text changes with auto-save
  const handleTextChange = useCallback((e) => {
    const newText = e.target.value;
    setLocalPrescription(newText);
    updateWordCount(newText);
    
    // Clear previous timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    // Set new timeout for auto-save
    saveTimeoutRef.current = setTimeout(() => {
      savePrescription(newText);
    }, autoSaveDelay);
  }, []);

  // Save prescription
  const savePrescription = useCallback(async (text) => {
    if (!onPrescriptionChange) return;
    
    setIsSaving(true);
    
    try {
      await onPrescriptionChange(text);
      setLastSaved(new Date());
      console.log('📝 Prescription saved successfully');
    } catch (error) {
      console.error('❌ Failed to save prescription:', error);
    } finally {
      setIsSaving(false);
    }
  }, [onPrescriptionChange]);

  // Manual save
  const handleManualSave = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    savePrescription(localPrescription);
  };

  // Insert template
  const insertTemplate = (template) => {
    const currentDate = new Date().toLocaleDateString('fa-IR');
    const header = `تاریخ: ${currentDate}\nبیمار: ${patientName || 'نامشخص'}\nپزشک: ${doctorName || 'نامشخص'}\n\n`;
    
    const newPrescription = header + template.content;
    setLocalPrescription(newPrescription);
    updateWordCount(newPrescription);
    setShowTemplates(false);
    
    // Save immediately
    savePrescription(newPrescription);
    
    // Focus textarea
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // Clear prescription
  const clearPrescription = () => {
    if (window.confirm('آیا مطمئن هستید که می‌خواهید نسخه را پاک کنید؟')) {
      setLocalPrescription('');
      updateWordCount('');
      savePrescription('');
      
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }
  };

  // Format timestamp
  const formatTimestamp = (date) => {
    if (!date) return '';
    
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return 'همین الان';
    if (diff < 3600) return `${Math.floor(diff / 60)} دقیقه پیش`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ساعت پیش`;
    return date.toLocaleDateString('fa-IR');
  };

  // Copy prescription to clipboard
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(localPrescription);
      // Could add a toast notification here
      console.log('📋 Prescription copied to clipboard');
    } catch (error) {
      console.error('❌ Failed to copy prescription:', error);
    }
  };

  // Download prescription as text file
  const downloadPrescription = () => {
    if (!localPrescription.trim()) return;
    
    const filename = `prescription_${patientName || 'patient'}_${new Date().toISOString().split('T')[0]}.txt`;
    const element = document.createElement('a');
    const file = new Blob([localPrescription], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="prescription-container">
      {/* Header */}
      <div className="prescription-header">
        <div className="header-info">
          <span className="patient-name">{patientName || 'بیمار'}</span>
          <span className="date">{new Date().toLocaleDateString('fa-IR')}</span>
        </div>
        
        <div className="header-actions">
          <button 
            className="action-btn templates-btn"
            onClick={() => setShowTemplates(!showTemplates)}
            title="قالب‌های آماده"
          >
            📋
          </button>
          
          <button 
            className="action-btn copy-btn"
            onClick={copyToClipboard}
            disabled={!localPrescription.trim()}
            title="کپی نسخه"
          >
            📄
          </button>
          
          <button 
            className="action-btn download-btn"
            onClick={downloadPrescription}
            disabled={!localPrescription.trim()}
            title="دانلود نسخه"
          >
            💾
          </button>
        </div>
      </div>

      {/* Templates Panel */}
      {showTemplates && (
        <div className="templates-panel">
          <div className="templates-header">
            <h4>قالب‌های آماده</h4>
            <button 
              className="close-templates"
              onClick={() => setShowTemplates(false)}
            >
              ✕
            </button>
          </div>
          
          <div className="templates-list">
            {prescriptionTemplates.map((template, index) => (
              <button
                key={index}
                className="template-item"
                onClick={() => insertTemplate(template)}
              >
                <span className="template-name">{template.name}</span>
                <span className="template-preview">
                  {template.content.substring(0, 50)}...
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Text Area */}
      <div className="prescription-editor">
        <textarea
          ref={textareaRef}
          value={localPrescription}
          onChange={handleTextChange}
          placeholder={isCallActive ? 
            "نسخه پزشکی را در اینجا بنویسید...\n\nمی‌توانید از قالب‌های آماده استفاده کنید یا نسخه را دستی تایپ کنید." :
            "نسخه پزشکی را در اینجا بنویسید..."
          }
          className="prescription-textarea"
          disabled={!isCallActive}
          dir="rtl"
        />
        
        {!isCallActive && (
          <div className="editor-overlay">
            <span>نسخه‌نویسی فقط در حین تماس امکان‌پذیر است</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="prescription-footer">
        <div className="footer-left">
          <span className="word-count">
            {wordCount} کلمه
          </span>
          
          {lastSaved && (
            <span className="last-saved">
              آخرین ذخیره: {formatTimestamp(lastSaved)}
            </span>
          )}
          
          {isSaving && (
            <span className="saving-indicator">
              در حال ذخیره...
            </span>
          )}
        </div>
        
        <div className="footer-right">
          <button 
            className="save-btn"
            onClick={handleManualSave}
            disabled={!isCallActive || isSaving}
            title="ذخیره دستی"
          >
            {isSaving ? '...' : '💾'}
          </button>
          
          <button 
            className="clear-btn"
            onClick={clearPrescription}
            disabled={!localPrescription.trim() || !isCallActive}
            title="پاک کردن نسخه"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {!isCallActive && (
        <div className="status-message inactive">
          ⚠️ نسخه‌نویسی فقط در حین تماس فعال است
        </div>
      )}
      
      {isCallActive && localPrescription.trim() && (
        <div className="status-message active">
          ✅ نسخه به صورت خودکار ذخیره می‌شود
        </div>
      )}

      {/* Keyboard Shortcuts Help */}
      <div className="keyboard-shortcuts">
        <small>
          میانبرها: Ctrl+S (ذخیره) • Ctrl+A (انتخاب همه) • Ctrl+C (کپی)
        </small>
      </div>
    </div>
  );
};

export default PrescriptionBox;
