import React, { useState } from 'react';
import '../styles/BankAccountDetails.css';
import leafLogo from '../assets/leaf.png';
import { userApi } from '../services/api';

export default function BankAccountDetails({ onNext, onBack, phoneNumber }) {
  const [formData, setFormData] = useState({
    bankAccountNumber: '',
    accountHolderName: '',
    ifscCode: '',
    bankName: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.bankAccountNumber.trim()) {
      newErrors.bankAccountNumber = 'Bank Account Number is required';
    } else if (!/^\d{9,18}$/.test(formData.bankAccountNumber)) {
      newErrors.bankAccountNumber = 'Bank Account Number must be 9-18 digits';
    }

    if (!formData.accountHolderName.trim()) {
      newErrors.accountHolderName = 'Account Holder Name is required';
    } else if (formData.accountHolderName.length < 3) {
      newErrors.accountHolderName = 'Name must be at least 3 characters';
    }

    if (!formData.ifscCode.trim()) {
      newErrors.ifscCode = 'IFSC Code is required';
    } else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(formData.ifscCode)) {
      newErrors.ifscCode = 'Invalid IFSC Code format (e.g., ICIC0001234)';
    }

    if (!formData.bankName.trim()) {
      newErrors.bankName = 'Bank Name is required';
    } else if (formData.bankName.length < 2) {
      newErrors.bankName = 'Bank Name must be at least 2 characters';
    }

    return newErrors;
  };

  const handleContinue = async () => {
    const newErrors = validateForm();

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      await userApi.saveBankAccount({
        bankAccountNumber: formData.bankAccountNumber,
        accountHolderName: formData.accountHolderName,
        ifscCode: formData.ifscCode,
        bankName: formData.bankName
      });
      console.log('Bank details saved to database:', formData);
    } catch (err) {
      console.error('Failed to save bank details:', err);
    } finally {
      setIsSubmitting(false);
      if (onNext) {
        onNext(formData);
      }
    }
  };

  return (
    <div className="bank-container">
      {/* Left Side - Image */}
      <div className="bank-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="bank-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="bank-right">
        <div className="bank-form-wrapper">
          {/* Logo Section */}
          <div className="bank-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="bank-logo"
              />
            </div>
            <h1 className="bank-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="bank-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="bank-form-content">
            <h2 className="bank-title">Bank Account Details</h2>

            {/* Bank Account Number */}
            <div className={`bank-group ${errors.bankAccountNumber ? 'error' : ''}`}>
              <label className="bank-label">Bank Account Number</label>
              <input
                type="text"
                name="bankAccountNumber"
                value={formData.bankAccountNumber}
                onChange={handleInputChange}
                placeholder="e.g. 768676767678"
                className={`bank-input ${errors.bankAccountNumber ? 'error-input' : ''}`}
              />
              {errors.bankAccountNumber && <span className="error-message">{errors.bankAccountNumber}</span>}
            </div>

            {/* Account Holder Name */}
            <div className={`bank-group ${errors.accountHolderName ? 'error' : ''}`}>
              <label className="bank-label">Bank Account Holder Name</label>
              <input
                type="text"
                name="accountHolderName"
                value={formData.accountHolderName}
                onChange={handleInputChange}
                placeholder="e.g. john doe"
                className={`bank-input ${errors.accountHolderName ? 'error-input' : ''}`}
              />
              {errors.accountHolderName && <span className="error-message">{errors.accountHolderName}</span>}
            </div>

            {/* IFSC Code */}
            <div className={`bank-group ${errors.ifscCode ? 'error' : ''}`}>
              <label className="bank-label">IFSC Code</label>
              <input
                type="text"
                name="ifscCode"
                value={formData.ifscCode}
                onChange={(e) => {
                  const upperValue = e.target.value.toUpperCase();
                  setFormData(prev => ({
                    ...prev,
                    ifscCode: upperValue
                  }));
                  if (errors.ifscCode) {
                    setErrors(prev => ({
                      ...prev,
                      ifscCode: ''
                    }));
                  }
                }}
                placeholder="e.g. ICICI0001234"
                className={`bank-input ${errors.ifscCode ? 'error-input' : ''}`}
              />
              {errors.ifscCode && <span className="error-message">{errors.ifscCode}</span>}
            </div>

            {/* Bank Name */}
            <div className={`bank-group ${errors.bankName ? 'error' : ''}`}>
              <label className="bank-label">Bank Name</label>
              <input
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
                placeholder="e.g. ICICI"
                className={`bank-input ${errors.bankName ? 'error-input' : ''}`}
              />
              {errors.bankName && <span className="error-message">{errors.bankName}</span>}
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
