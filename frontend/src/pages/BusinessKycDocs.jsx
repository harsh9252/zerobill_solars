import React, { useState } from 'react';
import '../styles/BusinessKycDocs.css';
import leafLogo from '../assets/leaf.png';
import { userApi } from '../services/api';

export default function BusinessKycDocs({ onNext, onBack, phoneNumber }) {
  const [brandLogo, setBrandLogo] = useState(null);
  const [gstFile, setGstFile] = useState(null);
  const [panFile, setPanFile] = useState(null);
  const [workPhotos, setWorkPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBrandLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (1MB max for logo)
      if (file.size > 1 * 1024 * 1024) {
        setErrors(prev => ({
          ...prev,
          brandLogo: 'File size must be less than 1MB'
        }));
        return;
      }
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        setErrors(prev => ({
          ...prev,
          brandLogo: 'Only JPG, PNG files are allowed'
        }));
        return;
      }
      setBrandLogo(file);
      setErrors(prev => ({
        ...prev,
        brandLogo: ''
      }));
    }
  };

  const handleGstFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        setErrors(prev => ({
          ...prev,
          gstFile: 'File size must be less than 10MB'
        }));
        return;
      }
      // Validate file type
      const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        setErrors(prev => ({
          ...prev,
          gstFile: 'Only PDF, JPG, PNG files are allowed'
        }));
        return;
      }
      setGstFile(file);
      setErrors(prev => ({
        ...prev,
        gstFile: ''
      }));
    }
  };

  const handlePanFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        setErrors(prev => ({
          ...prev,
          panFile: 'File size must be less than 10MB'
        }));
        return;
      }
      // Validate file type (images only for work photos)
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        setErrors(prev => ({
          ...prev,
          panFile: 'Only JPG, PNG files are allowed'
        }));
        return;
      }
      // Add to work photos array
      setWorkPhotos(prev => [...prev, file]);
      setErrors(prev => ({
        ...prev,
        panFile: ''
      }));
    }
  };

  const handleContinue = async () => {
    const newErrors = {};

    if (!gstFile) {
      newErrors.gstFile = 'Industry Certifications are required';
    }

    if (workPhotos.length === 0) {
      newErrors.panFile = 'At least one work photo is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      await userApi.saveKyc({
        certifications: [gstFile.name],
        work_photos: workPhotos.map(p => p.name)
      });
      console.log('Documents submitted to backend:', { brandLogo, gstFile, workPhotos });
    } catch (err) {
      console.error('Failed to submit KYC details to backend:', err);
    } finally {
      setIsSubmitting(false);
      if (onNext) {
        onNext({ brandLogo, gstFile, workPhotos });
      }
    }
  };

  const removeGstFile = () => {
    setGstFile(null);
    setErrors(prev => ({
      ...prev,
      gstFile: ''
    }));
  };

  const removePanFile = () => {
    setPanFile(null);
    setErrors(prev => ({
      ...prev,
      panFile: ''
    }));
  };

  return (
    <div className="kyc-container">
      {/* Left Side - Image */}
      <div className="kyc-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="kyc-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="kyc-right">
        <div className="kyc-form-wrapper">
          {/* Logo Section */}
          <div className="kyc-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="kyc-logo"
              />
            </div>
            <h1 className="kyc-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="kyc-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="kyc-form-content">
            <h2 className="kyc-title">Company Profile</h2>

            {/* Company Brand Logo */}
            <div className="kyc-group">
              <label className="kyc-label">Company Brand Logo</label>
              <p className="kyc-hint">JPG or PNG format, up to 1MB</p>
              
              <label className="logo-upload-circle">
                {brandLogo ? (
                  <img 
                    src={URL.createObjectURL(brandLogo)} 
                    alt="Brand Logo" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                  />
                ) : (
                  <div className="camera-icon">
                    <i className="fa-solid fa-camera"></i>
                  </div>
                )}
                <input 
                  type="file"
                  onChange={handleBrandLogoChange}
                  accept="image/jpeg,image/jpg,image/png"
                  className="hidden-input"
                />
              </label>
              {errors.brandLogo && <span className="error-message">{errors.brandLogo}</span>}
            </div>

            {/* Industry Certifications */}
            <div className="kyc-group">
              <label className="kyc-label">Industry Certifications</label>

              {gstFile ? (
                <div className="kyc-file-preview">
                  <div className="file-info">
                    <span className="file-icon">
                      <i className="fa-solid fa-file-pdf"></i>
                    </span>
                    <div className="file-details">
                      <p className="file-name">{gstFile.name}</p>
                      <p className="file-size">{(gstFile.size / (1024 * 1024)).toFixed(2)} MB • Uploaded successfully</p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    className="delete-btn"
                    onClick={removeGstFile}
                  >
                    <i className="fa-solid fa-trash"></i>
                  </button>
                </div>
              ) : (
                <label className="kyc-upload-box">
                  <div className="upload-icon">
                    <i className="fa-solid fa-cloud-arrow-up"></i>
                  </div>
                  <p className="upload-text">Tap to upload</p>
                  <p className="upload-hint">Supports PDF, JPG, PNG up to 10MB</p>
                  <input 
                    type="file"
                    onChange={handleGstFileChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden-input"
                  />
                </label>
              )}
              {errors.gstFile && <span className="error-message">{errors.gstFile}</span>}
            </div>

            {/* Previous Installations & Work */}
            <div className="kyc-group">
              <label className="kyc-label">Previous Installations & Work</label>

              <div className="work-gallery">
                {workPhotos.map((photo, index) => (
                  <div key={index} className="work-preview-item">
                    <img 
                      src={URL.createObjectURL(photo)} 
                      alt={`Work ${index + 1}`} 
                      className="work-preview-img"
                    />
                  </div>
                ))}
                <label className="add-photo-btn">
                  <div className="add-photo-icon">
                    <i className="fa-solid fa-image"></i>
                  </div>
                  <p className="add-photo-text">Add photo</p>
                  <input 
                    type="file"
                    onChange={handlePanFileChange}
                    accept="image/*"
                    className="hidden-input"
                    multiple
                  />
                </label>
              </div>
              {errors.panFile && <span className="error-message">{errors.panFile}</span>}
            </div>

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
            >
              Continue <span className="arrow">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
