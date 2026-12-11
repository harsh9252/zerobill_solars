import React, { useState } from 'react';
import '../styles/SelectVendorRole.css';
import leafLogo from '../assets/leaf.png';

export default function SelectVendorRole({ onNext, onBack, phoneNumber }) {
  const [selectedRole, setSelectedRole] = useState('');

  const vendorRoles = [
    {
      id: 'manufacturer',
      title: 'Manufacturer/OEM & Installer',
      description: 'Manufacture of solar equipments',
      icon: 'fa-solid fa-industry'
    },
    {
      id: 'distributor',
      title: 'Distributor & Installer',
      description: 'Distribute of solar equipment at scale',
      icon: 'fa-solid fa-truck'
    },
    {
      id: 'dealer',
      title: 'Dealer/Retailer/Installer',
      description: 'Buy and resell solar products',
      icon: 'fa-solid fa-shopping-cart'
    },
    {
      id: 'epc',
      title: 'EPC Agency/Company',
      description: 'Complete turnkey solutions',
      icon: 'fa-solid fa-briefcase'
    }
  ];

  const handleContinue = async () => {
    if (selectedRole) {
      console.log('Selected vendor role:', selectedRole);
      try {
        // Map frontend role IDs to backend business types
        const typeMap = {
          manufacturer: 'manufacturer',
          distributor: 'distributor',
          dealer: 'dealer',
          epc: 'epc'
        };
        
        // Save business type to backend
        const { updateBusinessType } = await import('../api/vendor.js');
        await updateBusinessType(typeMap[selectedRole]);
        
        if (onNext) {
          onNext(selectedRole);
        }
      } catch (err) {
        console.error('Failed to save business type:', err);
        alert(err.message || 'Failed to save business type');
      }
    }
  };

  return (
    <div className="vendor-role-container">
      {/* Left Side - Image */}
      <div className="vendor-role-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="vendor-role-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="vendor-role-right">
        <div className="vendor-role-form-wrapper">
          {/* Logo Section */}
          <div className="vendor-role-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="vendor-role-logo"
              />
            </div>
            <h1 className="vendor-role-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="vendor-role-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="vendor-role-form-content">
            <h2 className="vendor-role-title">Select Your Role</h2>
            <p className="vendor-role-subtitle">Choose the category that best describes your business</p>

            {/* Role Options */}
            <div className="vendor-role-options">
              {vendorRoles.map((role) => (
                <div 
                  key={role.id}
                  className={`vendor-role-card ${selectedRole === role.id ? 'active' : ''}`}
                  onClick={() => setSelectedRole(role.id)}
                >
                  <div className="vendor-role-card-content">
                    <div className="vendor-role-icon">
                      <i className={role.icon}></i>
                    </div>
                    <div className="vendor-role-info">
                      <h3 className="vendor-role-card-title">{role.title}</h3>
                      <p className="vendor-role-card-desc">{role.description}</p>
                    </div>
                  </div>
                  <div className="vendor-role-radio">
                    <div className={`radio-circle ${selectedRole === role.id ? 'active' : ''}`}></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
              disabled={!selectedRole}
            >
              Continue <span className="arrow">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
