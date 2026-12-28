import React, { useState, useEffect, useMemo } from 'react';
import '../styles/PostRequirement.css';
import { INDIA_STATES, getCitiesForState } from '../../data/indiaLocations';
import CustomDropdown from '../../components/CustomDropdown';
import { useSettings } from '../../hooks/useSettings';
import {
  createRequirement,
  getMyRequirement,
  updateMyRequirement,
  deleteRequirementFile,
} from '../../api/customer';
import {
  createRazorpayOrder,
  openRazorpayCheckout,
  verifyRazorpayPayment,
} from '../../api/payments';

export default function PostRequirement({ onClose, onContinue }) {
  const { settings } = useSettings();
  const capacityEstimationFee = Number(settings?.capacity_estimation_fee ?? 0);

  const [editId] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('edit');
    return id ? Number(id) : null;
  });

  const [formData, setFormData] = useState({
    projectTitle: '',
    propertyType: 'residential',
    solutionType: []
  });

  const [currentStep, setCurrentStep] = useState(() => {
    // Initialize from URL on first render
    const params = new URLSearchParams(window.location.search);
    const stepFromUrl = params.get('step');
    if (stepFromUrl) {
      const step = parseInt(stepFromUrl);
      if (step >= 1 && step <= 5) {
        return step;
      }
    }
    return 1;
  });
  
  const [capacity, setCapacity] = useState('');
  const [capacityKnown, setCapacityKnown] = useState('yes');
  const [location, setLocation] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [errors, setErrors] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [billFiles, setBillFiles] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [existingBills, setExistingBills] = useState([]);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editId));
  const [isPosted, setIsPosted] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [locationModal, setLocationModal] = useState(null);

  // Load existing requirement when editing (?edit=<id>)
  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoadingEdit(true);
    getMyRequirement(editId)
      .then((req) => {
        if (!active || !req) return;
        setFormData({
          projectTitle: req.title || '',
          propertyType: req.propertyType || 'residential',
          solutionType: Array.isArray(req.solutionTypes) ? req.solutionTypes : [],
        });
        setCapacityKnown(req.capacityKnown ? 'yes' : 'no');
        setCapacity(req.capacityKw != null ? String(req.capacityKw) : '');
        setState(req.state || '');
        setCity(req.city || '');
        setLocation(req.locationText || '');
        setCoords({ lat: req.latitude ?? null, lng: req.longitude ?? null });
        const normalizedNotes = Array.isArray(req.notes)
          ? req.notes
              .map((n) => (typeof n === 'string' ? n : (n?.note ?? n?.text ?? '')))
              .filter(Boolean)
              .join('\n')
          : (typeof req.notes === 'string' ? req.notes : '');
        setAdditionalNotes(normalizedNotes);
        setExistingPhotos(req.photos || []);
        setExistingBills(req.electricityBills || []);
      })
      .catch((err) => {
        if (active) setErrors({ submit: err.message || 'Failed to load requirement for editing' });
      })
      .finally(() => {
        if (active) setLoadingEdit(false);
      });
    return () => { active = false; };
  }, [editId]);

  // Update URL when step changes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('step', currentStep);
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [currentStep]);

  const stateOptions = useMemo(
    () => INDIA_STATES.map((st) => ({ value: st, label: st })),
    []
  );
  const cityOptions = useMemo(
    () => getCitiesForState(state).map((c) => ({ value: c, label: c })),
    [state]
  );

  const propertyTypes = [
    { id: 'residential', label: 'Residential', icon: 'home' },
    { id: 'commercial', label: 'Commercial', icon: 'building' },
    { id: 'industrial', label: 'Industrial', icon: 'factory' }
  ];

  const solutionTypes = [
    { id: 'rooftop-solar', label: 'Rooftop solar', icon: 'sun' },
    { id: 'solar-heater', label: 'Solar heater', icon: 'flame' },
    { id: 'solar-pump', label: 'Solar pump', icon: 'droplet' },
    { id: 'wind-turbine', label: 'Wind Turbine', icon: 'wind' },
    { id: 'bos', label: 'BOS(balance of system)', icon: 'gear' },
    { id: 'battery-storage', label: 'Battery energy storage', icon: 'battery' },
    { id: 'solar-battery', label: 'Solar + battery energy storage', icon: 'sun-battery' }
  ];

  const renderIcon = (iconType) => {
    switch(iconType) {
      case 'home':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
          </svg>
        );
      case 'building':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/><path d="M9.5 9h1v4h-1zm3 0h1v4h-1z"/>
          </svg>
        );
      case 'factory':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/><path d="M7 7h2v10H7zm5 0h2v10h-2zm5 0h2v10h-2z"/>
          </svg>
        );
      case 'sun':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="5"/><path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m5.08 5.08l4.24 4.24M1 12h6m6 0h6m-15.78 7.78l4.24-4.24m5.08-5.08l4.24-4.24"/>
          </svg>
        );
      case 'flame':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z"/>
          </svg>
        );
      case 'droplet':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.32 0z"/>
          </svg>
        );
      case 'wind':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M9.59 4.59A2 2 0 1 1 7.46 6.73m1.97-2.38A6 6 0 0 1 21 9a6 6 0 0 1-9.09 5.55m7.12-7.12A9.01 9.01 0 0 0 7.07 12H2.26m19.48 0a9 9 0 0 1-5.12 4.86M2.26 12.5a9 9 0 0 0 17.37 5"/>
          </svg>
        );
      case 'gear':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.62l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.48.1.62l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.62l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.48-.1-.62l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
          </svg>
        );
      case 'battery':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M17 4h-1V3h-4v1H7c-1.1 0-1.99.9-1.99 2L5 20c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H7V6h10v14zm-5-2h2v-2h-2v2zm0-4h2v-2h-2v2z"/>
          </svg>
        );
      case 'sun-battery':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8" cy="8" r="3"/><path d="M8 1v4m0 4v4M3.22 3.22l2.83 2.83m2 4.24l2.83 2.83M1 8h4m4 0h4m-10.78 7.78l2.83-2.83m2 2.83l2.83-2.83"/>
          </svg>
        );
      default:
        return null;
    }
  };

  const handleProjectTitleChange = (e) => {
    setFormData({ ...formData, projectTitle: e.target.value });
  };

  const handlePropertyTypeChange = (type) => {
    setFormData({ ...formData, propertyType: type });
  };

  const handleSolutionTypeToggle = (solutionId) => {
    setFormData(prev => ({
      ...prev,
      solutionType: prev.solutionType.includes(solutionId)
        ? prev.solutionType.filter(id => id !== solutionId)
        : [...prev.solutionType, solutionId]
    }));
  };

  const handleCapacityIncrease = () => {
    const currentValue = parseInt(capacity) || 0;
    setCapacity((currentValue + 1).toString());
  };

  const handleCapacityDecrease = () => {
    const currentValue = parseInt(capacity) || 0;
    if (currentValue > 0) {
      setCapacity((currentValue - 1).toString());
    }
  };

  const handleContinue = () => {
    if (currentStep === 1) {
      // Step 1 validation
      const newErrors = {};
      if (!formData.projectTitle) {
        newErrors.projectTitle = 'Please enter a project title';
      }
      if (formData.solutionType.length === 0) {
        newErrors.solutionType = 'Please select at least one solution type';
      }
      
      if (Object.keys(newErrors).length === 0) {
        setCurrentStep(2);
        setErrors({});
      } else {
        setErrors(newErrors);
      }
    } else if (currentStep === 2) {
      // Step 2 validation
      if (capacityKnown === 'yes' && !capacity) {
        setErrors({ capacity: 'Please enter the capacity value' });
        return;
      }
      if (capacityKnown === 'yes' && capacity) {
        setCurrentStep(3);
        setErrors({});
      } else if (capacityKnown === 'no') {
        setCurrentStep(3);
        setErrors({});
      } else {
        setErrors({ capacity: 'Please select a capacity option' });
      }
    } else if (currentStep === 3) {
      // Step 3 validation
      const locErrors = {};
      if (!state) locErrors.state = 'Please select a state';
      if (!city) locErrors.city = 'Please select a city';
      if (Object.keys(locErrors).length > 0) {
        setErrors(locErrors);
        return;
      }
      // Continue to Step 4
      setCurrentStep(4);
      setErrors({});
    } else if (currentStep === 4) {
      // Step 4 validation - require at least one photograph (and bills for Path B)
      const step4Errors = {};
      if (uploadedFiles.length + existingPhotos.length === 0) {
        step4Errors.uploadedFiles = 'Please upload at least one photograph';
      }
      if (capacityKnown === 'no' && billFiles.length + existingBills.length === 0) {
        step4Errors.billFiles = 'Please upload 3-6 months of electricity bills for capacity estimation';
      }
      if (Object.keys(step4Errors).length > 0) {
        setErrors(step4Errors);
        return;
      }
      // Continue to Step 5 (Review)
      setCurrentStep(5);
      setErrors({});
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      // If on Step 1, close the modal
      onClose();
    }
  };

  const filterValidFiles = (files) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    return files.filter(file => {
      if (file.size > maxSize) {
        alert(`File ${file.name} is too large. Max size is 10MB`);
        return false;
      }
      if (!allowedTypes.includes(file.type)) {
        alert(`File ${file.name} has unsupported format. Allowed: PDF, JPG, PNG`);
        return false;
      }
      return true;
    });
  };

  const handleFileUpload = (e) => {
    const validFiles = filterValidFiles(Array.from(e.target.files || []));
    setUploadedFiles(prev => [...prev, ...validFiles]);
    if (validFiles.length > 0) {
      setErrors(prev => ({ ...prev, uploadedFiles: undefined }));
    }
  };

  const handleBillUpload = (e) => {
    const validFiles = filterValidFiles(Array.from(e.target.files || []));
    setBillFiles(prev => [...prev, ...validFiles]);
    if (validFiles.length > 0) {
      setErrors(prev => ({ ...prev, billFiles: undefined }));
    }
  };

  const handleRemoveFile = (index) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  const handleRemoveBillFile = (index) => {
    setBillFiles(billFiles.filter((_, i) => i !== index));
  };

  const handleDeleteExistingFile = async (fileId, kind) => {
    if (!editId) return;
    try {
      await deleteRequirementFile(editId, fileId);
      if (kind === 'electricity_bill') {
        setExistingBills(prev => prev.filter(f => f.id !== fileId));
      } else {
        setExistingPhotos(prev => prev.filter(f => f.id !== fileId));
      }
    } catch (err) {
      setErrors(prev => ({ ...prev, uploadedFiles: err.message || 'Unable to delete file' }));
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrors(prev => ({ ...prev, state: 'Geolocation is not supported by your browser' }));
      return;
    }
    
    // Show loading state
    setFetchingLocation(true);
    setErrors(prev => {
      const { state, city, ...rest } = prev;
      return rest;
    });
    
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        
        setCoords({ lat, lng });
        
        // Reverse geocode using Nominatim (OpenStreetMap)
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
            {
              headers: {
                'User-Agent': 'ZeroBillSolars/1.0'
              }
            }
          );
          
          if (!response.ok) {
            throw new Error('Unable to fetch location details');
          }
          
          const data = await response.json();
          const address = data.address || {};
          
          // Extract state and city from response
          const detectedState = address.state;
          const detectedCity = address.city || address.town || address.village || address.county;
          
          // Find matching state from our INDIA_STATES
          const matchedState = INDIA_STATES.find(
            s => s.toLowerCase() === detectedState?.toLowerCase()
          );
          
          if (matchedState) {
            setState(matchedState);
            
            // Find matching city for the state
            const citiesForState = getCitiesForState(matchedState);
            const matchedCity = citiesForState.find(
              c => c.toLowerCase() === detectedCity?.toLowerCase()
            );
            
            if (matchedCity) {
              setCity(matchedCity);
              setErrors(prev => {
                const { state, city, ...rest } = prev;
                return rest;
              });
            } else if (detectedCity) {
              // City not in our list, but set it anyway
              setCity(detectedCity);
              setErrors(prev => {
                const { state, city, ...rest } = prev;
                return rest;
              });
            } else {
              setErrors(prev => ({ 
                ...prev, 
                state: `Location detected: ${matchedState}. Please select city manually.` 
              }));
            }
          } else {
            setErrors(prev => ({ 
              ...prev, 
              state: 'Unable to match location to our database. Please select state and city manually.' 
            }));
          }
          
          // Set the location text if available
          if (address.suburb || address.neighbourhood) {
            setLocation(address.suburb || address.neighbourhood);
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          setErrors(prev => ({ 
            ...prev, 
            state: 'GPS location captured but unable to detect state/city. Please select manually.' 
          }));
        } finally {
          setFetchingLocation(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        if (error.code === 1) {
          setLocationModal({
            title: 'Location Permission Needed',
            message:
              'Location access is blocked in your browser. Please allow location access from the browser address bar (lock/site-settings icon) and turn on device location, then try again.'
          });
        } else if (error.code === 2) {
          setLocationModal({
            title: 'Turn On Location',
            message:
              'Unable to detect your location. Please turn on your device/browser location services and try again.'
          });
        } else {
          setLocationModal({
            title: 'Location Request Timed Out',
            message:
              'Taking too long to fetch your location. Please make sure location is turned on and try again.'
          });
        }
        setErrors(prev => ({
          ...prev,
          state: 'Unable to fetch GPS location. Please select state and city manually.'
        }));
        setFetchingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const mapServerErrorsToStep = (err) => {
    const fieldToStep = {
      title: { step: 1, key: 'projectTitle' },
      projectTitle: { step: 1, key: 'projectTitle' },
      propertyType: { step: 1, key: 'propertyType' },
      solutionTypes: { step: 1, key: 'solutionType' },
      solutionType: { step: 1, key: 'solutionType' },
      capacityKnown: { step: 2, key: 'capacity' },
      capacityKw: { step: 2, key: 'capacity' },
      capacity: { step: 2, key: 'capacity' },
      state: { step: 3, key: 'state' },
      city: { step: 3, key: 'city' },
      locationText: { step: 3, key: 'city' },
      pincode: { step: 3, key: 'city' },
      photos: { step: 4, key: 'uploadedFiles' },
      uploadedFiles: { step: 4, key: 'uploadedFiles' },
      electricityBills: { step: 4, key: 'billFiles' },
      billFiles: { step: 4, key: 'billFiles' },
      notes: { step: 4, key: 'notes' },
    };

    const nextErrors = {};
    let earliestStep = null;

    if (Array.isArray(err?.errors) && err.errors.length > 0) {
      for (const item of err.errors) {
        const mapped = fieldToStep[item.field] || { step: 5, key: 'submit' };
        nextErrors[mapped.key] = item.message;
        if (earliestStep === null || mapped.step < earliestStep) {
          earliestStep = mapped.step;
        }
      }
    } else {
      nextErrors.submit = err?.message || 'Failed to submit requirement';
    }

    setErrors(nextErrors);
    if (earliestStep && earliestStep >= 1 && earliestStep <= 4) {
      setCurrentStep(earliestStep);
    }
  };

  const handleSubmitRequirement = async () => {
    try {
      setSubmitting(true);
      setErrors({});

      const fd = new FormData();
      fd.append('title', formData.projectTitle);
      fd.append('propertyType', formData.propertyType);
      fd.append('solutionTypes', JSON.stringify(formData.solutionType));
      fd.append('capacityKnown', capacityKnown === 'yes' ? 'true' : 'false');
      if (capacityKnown === 'yes' && capacity) {
        fd.append('capacityKw', capacity);
      }
      fd.append('state', state);
      fd.append('city', city);
      if (location) fd.append('locationText', location);
      if (coords.lat != null) fd.append('lat', String(coords.lat));
      if (coords.lng != null) fd.append('lng', String(coords.lng));
      if (additionalNotes) fd.append('notes', additionalNotes);

      uploadedFiles.forEach((file) => fd.append('photos', file));
      if (capacityKnown === 'no') {
        billFiles.forEach((file) => fd.append('electricityBills', file));
      }

      if (!editId && capacityKnown === 'no' && capacityEstimationFee > 0) {
        const rzpOrder = await createRazorpayOrder({
          amount: capacityEstimationFee,
          reference: `est_fee_${Date.now()}`,
        });
        if (rzpOrder?.provider === 'razorpay' && rzpOrder?.gatewayOrderId && rzpOrder?.keyId) {
          const rzpResp = await openRazorpayCheckout({
            keyId: rzpOrder.keyId,
            amount: rzpOrder.amount ?? capacityEstimationFee,
            orderId: rzpOrder.gatewayOrderId,
            description: 'Capacity Estimation Fee',
          });
          await verifyRazorpayPayment(rzpResp);
        }
      }

      const saved = editId
        ? await updateMyRequirement(editId, fd)
        : await createRequirement(fd);

      onContinue?.({
        state,
        city,
        location,
        projectTitle: formData.projectTitle,
        propertyType: formData.propertyType,
        solutionType: formData.solutionType,
        capacityKnown,
        capacity,
        additionalNotes,
        uploadedFiles,
        billFiles,
        requirement: saved,
      });
      setIsPosted(true);
    } catch (err) {
      mapServerErrorsToStep(err);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    if (currentStep === 1) {
      return (
        <div className="form-section">
          <h1 className="post-requirement-title">Post Requirement</h1>
          <p className="post-requirement-subtitle">Enter your business details accordingly.</p>

          <div className="form-group">
            <h2 className="form-question">What solar solutions are you looking for?</h2>

            <div className="form-group">
              <label className="form-label">PROJECT TITLE</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Rooftop Solar for 3-Bedroom Home"
                value={formData.projectTitle}
                onChange={handleProjectTitleChange}
              />
              {errors.projectTitle && (
                <p className="form-error">{errors.projectTitle}</p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">PROPERTY TYPE</label>
              <div className="property-type-options">
                {propertyTypes.map(type => (
                  <button
                    key={type.id}
                    className={`property-type-btn ${formData.propertyType === type.id ? 'active' : ''}`}
                    onClick={() => handlePropertyTypeChange(type.id)}
                  >
                    <span className="property-icon">{renderIcon(type.icon)}</span>
                    <span className="property-label">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">SOLUTION TYPE</label>
              <div className="solution-type-options">
                {solutionTypes.map(solution => (
                  <button
                    key={solution.id}
                    className={`solution-type-btn ${formData.solutionType.includes(solution.id) ? 'active' : ''}`}
                    onClick={() => handleSolutionTypeToggle(solution.id)}
                  >
                    <span className="solution-icon">{renderIcon(solution.icon)}</span>
                    <span className="solution-label">{solution.label}</span>
                  </button>
                ))}
              </div>
              {errors.solutionType && (
                <p className="form-error">{errors.solutionType}</p>
              )}
            </div>

            <button className="form-continue-btn" onClick={handleContinue}>
              Continue →
            </button>
          </div>
        </div>
      );
    } else if (currentStep === 2) {
      return (
        <div className="form-section">
          <h1 className="post-requirement-title">Post Requirement</h1>
          <p className="post-requirement-subtitle">Enter your business details accordingly.</p>

          <h2 className="form-question">Do you know the capacity you need?</h2>

          <div className="capacity-options">
            <button
              className={`capacity-option ${capacityKnown === 'yes' ? 'active' : ''}`}
              onClick={() => setCapacityKnown('yes')}
            >
              <span className="capacity-radio"></span>
              <span className="capacity-text">I know it</span>
              <span className="capacity-subtext">Understand kW's & location</span>
            </button>
            <button
              className={`capacity-option ${capacityKnown === 'no' ? 'active' : ''}`}
              onClick={() => setCapacityKnown('no')}
            >
              <span className="capacity-radio"></span>
              <span className="capacity-text">I don't know</span>
              <span className="capacity-badge">
                {capacityEstimationFee > 0 ? `₹${capacityEstimationFee} FEE APPLIES` : 'FREE ESTIMATE'}
              </span>
              <span className="capacity-subtext">
                Upload 3-6 months bills{capacityEstimationFee > 0 ? ` • Estimation fee: ₹${capacityEstimationFee}` : ''}
              </span>
            </button>
          </div>

          {capacityKnown === 'yes' && (
            <div className="capacity-input-group">
              <button 
                type="button"
                className="capacity-decrease"
                onClick={handleCapacityDecrease}
              >
                −
              </button>
              <input
                type="number"
                className="capacity-input"
                placeholder="kWs"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                min="0"
              />
              <button 
                type="button"
                className="capacity-increase"
                onClick={handleCapacityIncrease}
              >
                +
              </button>
            </div>
          )}

          {errors.capacity && (
            <p className="form-error">{errors.capacity}</p>
          )}

          <button className="form-continue-btn" onClick={handleContinue}>
            Continue →
          </button>
        </div>
      );
    } else if (currentStep === 3) {
      return (
        <div className="form-section">
          <h1 className="post-requirement-title">Post Requirement</h1>
          <p className="post-requirement-subtitle">Enter your business details accordingly.</p>

          <h2 className="form-question">Where is your project located?</h2>

          <div className="location-row">
            <div className="form-group">
              <label className="form-label">STATE</label>
              <CustomDropdown
                placeholder="Select state"
                options={stateOptions}
                value={state}
                searchable
                searchPlaceholder="Search state..."
                onChange={(val) => {
                  setState(val);
                  setCity('');
                  setErrors({});
                }}
              />
              {errors.state && <p className="form-error">{errors.state}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">CITY</label>
              <CustomDropdown
                placeholder={state ? 'Select city' : 'Select state first'}
                options={cityOptions}
                value={city}
                disabled={!state}
                searchable
                searchPlaceholder="Search city..."
                onChange={(val) => {
                  setCity(val);
                  setErrors({});
                }}
              />
              {errors.city && <p className="form-error">{errors.city}</p>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">AREA / STREET (OPTIONAL)</label>
            <div className="location-search">
              <svg className="location-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 13 8 13s8-7.75 8-13c0-4.42-3.58-8-8-8zm0 11c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"/>
              </svg>
              <input
                type="text"
                className="location-input"
                placeholder="Area, street or landmark"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className="location-map">
            <div className="map-placeholder">
              <div className="map-marker"></div>
              <span>
                {[city, state].filter(Boolean).join(', ') || 'Select state and city'}
                {coords.lat != null && coords.lng != null ? ` (${coords.lat}, ${coords.lng})` : ''}
              </span>
            </div>
          </div>

          <div className="location-divider-wrapper">
            <div className="location-divider-line"></div>
            <p className="location-manual-text">or search manually</p>
            <div className="location-divider-line"></div>
          </div>

          <button 
            type="button" 
            className="location-current-btn" 
            onClick={handleUseCurrentLocation}
            disabled={fetchingLocation}
          >
            {fetchingLocation ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i>
                <span>Fetching location...</span>
              </>
            ) : coords.lat != null && coords.lng != null && state && city ? (
              <>
                <i className="fa-solid fa-check-circle"></i>
                <span>Location set: {city}, {state}</span>
              </>
            ) : coords.lat != null && coords.lng != null ? (
              <>
                <i className="fa-solid fa-crosshairs"></i>
                <span>GPS captured ({coords.lat}, {coords.lng})</span>
              </>
            ) : (
              <>
                <i className="fa-solid fa-crosshairs"></i>
                <span>Use current location</span>
              </>
            )}
            <svg className="chevron-icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M8.59 16.34l4.58-4.59-4.58-4.59L10 5.75l6 6-6 6z"/>
            </svg>
          </button>

          <button className="form-continue-btn" onClick={handleContinue}>
            Continue →
          </button>
        </div>
      );
    } else if (currentStep === 4) {
      return (
        <div className="form-section">
          <h1 className="post-requirement-title">Post Requirement</h1>
          <p className="post-requirement-subtitle">Enter your business details accordingly.</p>

          <h2 className="form-question">About your project</h2>

          <div className="form-group">
            <label className="form-label">UPLOAD ROOF OR SITE PHOTOGRAPHS</label>
            <label className="upload-area">
              <div className="upload-icon">
                <i className="fa-solid fa-arrow-up-from-bracket"></i>
              </div>
              <p className="upload-text">Tap to upload</p>
              <p className="upload-subtext">Supports PDF, JPG, PNG up to 10MB • You can add multiple photos</p>
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
            {errors.uploadedFiles && (
              <p className="form-error">{errors.uploadedFiles}</p>
            )}
            {(existingPhotos.length > 0 || uploadedFiles.length > 0) && (
              <div className="uploaded-files-list">
                {existingPhotos.map((file) => (
                  <div key={`existing-photo-${file.id}`} className="uploaded-file-item">
                    <i className="fa-solid fa-file"></i>
                    <span>{file.originalName || file.filePath}</span>
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={() => handleDeleteExistingFile(file.id, 'photo')}
                      title="Remove file"
                    >
                      <i className="fa-solid fa-trash"></i>
                    </button>
                  </div>
                ))}
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="uploaded-file-item">
                    <i className="fa-solid fa-file"></i>
                    <span>{file.name}</span>
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={() => handleRemoveFile(index)}
                      title="Remove file"
                    >
                      <i className="fa-solid fa-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {capacityKnown === 'no' && (
            <div className="form-group">
              <label className="form-label">UPLOAD ELECTRICITY BILLS (3-6 MONTHS) — REQUIRED</label>
              <label className="upload-area">
                <div className="upload-icon">
                  <i className="fa-solid fa-file-invoice"></i>
                </div>
                <p className="upload-text">Tap to upload electricity bills</p>
                <p className="upload-subtext">
                  Supports PDF, JPG, PNG up to 10MB • Estimation fee: ₹{capacityEstimationFee}
                </p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleBillUpload}
                  style={{ display: 'none' }}
                />
              </label>
              {errors.billFiles && (
                <p className="form-error">{errors.billFiles}</p>
              )}
              {(existingBills.length > 0 || billFiles.length > 0) && (
                <div className="uploaded-files-list">
                  {existingBills.map((file) => (
                    <div key={`existing-bill-${file.id}`} className="uploaded-file-item">
                      <i className="fa-solid fa-file-invoice"></i>
                      <span>{file.originalName || file.filePath}</span>
                      <button
                        type="button"
                        className="file-delete-btn"
                        onClick={() => handleDeleteExistingFile(file.id, 'electricity_bill')}
                        title="Remove bill"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  ))}
                  {billFiles.map((file, index) => (
                    <div key={index} className="uploaded-file-item">
                      <i className="fa-solid fa-file-invoice"></i>
                      <span>{file.name}</span>
                      <button
                        type="button"
                        className="file-delete-btn"
                        onClick={() => handleRemoveBillFile(index)}
                        title="Remove bill"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">ADDITIONAL NOTES</label>
            <textarea
              className="form-textarea"
              placeholder="Add any specific notes or roof conditions (optional)"
              rows="4"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
            />
          </div>

          <button className="form-continue-btn" onClick={handleContinue}>
            Continue →
          </button>
        </div>
      );
    } else if (currentStep === 5) {
      return (
        <div className="form-section">
          <h1 className="post-requirement-title">Review your project requirements</h1>
          <p className="post-requirement-subtitle">Enter your business details accordingly.</p>

          {/* LOCATION */}
          <div className="review-section">
            <div className="review-section-header">
              <label className="review-label">LOCATION</label>
              <button 
                className="review-edit-btn"
                onClick={() => setCurrentStep(3)}
              >
                <i className="fa-solid fa-pen"></i>
                Edit
              </button>
            </div>
            <div className="review-item">
              <div className="review-item-icon">
                <i className="fa-solid fa-location-dot"></i>
              </div>
              <div className="review-item-content">
                <p className="review-item-title">{[location, city].filter(Boolean).join(', ')}</p>
                <p className="review-item-subtitle">{state}</p>
              </div>
            </div>
          </div>

          {/* SYSTEM SIZE */}
          <div className="review-section">
            <div className="review-section-header">
              <label className="review-label">SYSTEM SIZE</label>
              <button 
                className="review-edit-btn"
                onClick={() => setCurrentStep(2)}
              >
                <i className="fa-solid fa-pen"></i>
                Edit
              </button>
            </div>
            <div className="review-item">
              <div className="review-item-icon">
                <i className="fa-solid fa-bolt"></i>
              </div>
              <div className="review-item-content">
                <p className="review-item-title">
                  {capacityKnown === 'yes' ? `${capacity || '0'} kWp System Capacity` : 'Capacity to be estimated by ZBE'}
                </p>
                <p className="review-item-subtitle">
                  {capacityKnown === 'yes'
                    ? 'Customer-specified capacity'
                    : `Path B estimation from bills (Fee: ₹${capacityEstimationFee})`}
                </p>
              </div>
            </div>
          </div>

          {/* SPECIFICATIONS */}
          <div className="review-section">
            <div className="review-section-header">
              <label className="review-label">SPECIFICATIONS</label>
              <button 
                className="review-edit-btn"
                onClick={() => setCurrentStep(1)}
              >
                <i className="fa-solid fa-pen"></i>
                Edit
              </button>
            </div>
            {formData.solutionType.map((solutionId, index) => {
              const solution = solutionTypes.find(s => s.id === solutionId);
              return (
                <div key={index} className="review-item">
                  <div className="review-item-icon">
                    {renderIcon(solution.icon)}
                  </div>
                  <div className="review-item-content">
                    <p className="review-item-title">{solution.label}</p>
                    <p className="review-item-subtitle">
                      {solutionId === 'rooftop-solar' && 'Generate clean electricity from sunlight'}
                      {solutionId === 'solar-heater' && 'Solar heating solution'}
                      {solutionId === 'solar-pump' && 'Solar powered pump system'}
                      {solutionId === 'wind-turbine' && 'Wind energy generation'}
                      {solutionId === 'bos' && 'Balance of system components'}
                      {solutionId === 'battery-storage' && 'Energy storage solution'}
                      {solutionId === 'solar-battery' && 'Solar with battery storage'}
                    </p>
                  </div>
                </div>
              );
            })}
            <div className="review-item">
              <div className="review-item-icon">
                <i className="fa-solid fa-home"></i>
              </div>
              <div className="review-item-content">
                <p className="review-item-title">{formData.propertyType.charAt(0).toUpperCase() + formData.propertyType.slice(1)} Property</p>
                <p className="review-item-subtitle">Single family household setup</p>
              </div>
            </div>
          </div>

          {/* DOCUMENTS */}
          {(uploadedFiles.length > 0 || existingPhotos.length > 0 || billFiles.length > 0 || existingBills.length > 0 || additionalNotes) && (
            <div className="review-section">
              <div className="review-section-header">
                <label className="review-label">DOCUMENTS</label>
                <button 
                  className="review-edit-btn"
                  onClick={() => setCurrentStep(4)}
                >
                  <i className="fa-solid fa-pen"></i>
                  Edit
                </button>
              </div>
              {existingPhotos.map((file) => (
                <div key={`rev-ep-${file.id}`} className="review-document-item">
                  <i className="fa-solid fa-file"></i>
                  <div className="review-document-content">
                    <p className="review-document-name">{file.originalName || file.filePath}</p>
                    <p className="review-document-size">Site photo · Uploaded</p>
                  </div>
                </div>
              ))}
              {uploadedFiles.map((file, index) => (
                <div key={`rev-np-${index}`} className="review-document-item">
                  <i className="fa-solid fa-file"></i>
                  <div className="review-document-content">
                    <p className="review-document-name">{file.name}</p>
                    <p className="review-document-size">{(file.size / 1024 / 1024).toFixed(2)} MB · Site photo</p>
                  </div>
                </div>
              ))}
              {existingBills.map((file) => (
                <div key={`rev-eb-${file.id}`} className="review-document-item">
                  <i className="fa-solid fa-file-invoice"></i>
                  <div className="review-document-content">
                    <p className="review-document-name">{file.originalName || file.filePath}</p>
                    <p className="review-document-size">Electricity bill · Uploaded</p>
                  </div>
                </div>
              ))}
              {billFiles.map((file, index) => (
                <div key={`rev-nb-${index}`} className="review-document-item">
                  <i className="fa-solid fa-file-invoice"></i>
                  <div className="review-document-content">
                    <p className="review-document-name">{file.name}</p>
                    <p className="review-document-size">{(file.size / 1024 / 1024).toFixed(2)} MB · Electricity bill</p>
                  </div>
                </div>
              ))}
              {additionalNotes && (
                <div className="review-notes-item">
                  <i className="fa-solid fa-note-sticky"></i>
                  <div className="review-notes-content">
                    <p className="review-notes-title">Additional notes</p>
                    <p className="review-notes-text">{additionalNotes}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {errors.submit && <p className="form-error">{errors.submit}</p>}

          <button
            className="form-submit-btn"
            disabled={submitting || loadingEdit}
            onClick={handleSubmitRequirement}
          >
            {submitting ? 'Submitting...' : editId ? 'Save Changes' : 'Post Project'}
          </button>
        </div>
      );
    }
  };

  return (
    <div className="post-requirement-container">
      <div className={`post-requirement-left ${isPosted ? 'hidden' : ''}`}>
        <img src="/login-images/1.jpg" alt="Solar and Wind Energy" className="post-requirement-image" />
      </div>

      <div className={`post-requirement-right ${isPosted ? 'full-screen' : ''}`}>
        {isPosted ? (
          <div className="success-screen">
            <div className="success-icon">
              <i className="fa-solid fa-hourglass"></i>
            </div>
            <h2 className="success-title">Your Project is Under Review</h2>
            <p className="success-subtitle">Your project is currently under review by our admin team. Once it's approved, we'll notify you.</p>
            <button className="success-button" onClick={onClose}>
              Go Back to Dashboard
            </button>
          </div>
        ) : (
          <>
            <div className="post-requirement-header">
              <button className="post-requirement-back" onClick={handleBack}>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              
              {currentStep !== 5 && (
                <div className="post-requirement-progress">
                  <span className="progress-text">Step {currentStep} of 4</span>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${(currentStep / 4) * 100}%` }}></div>
                  </div>
                </div>
              )}
            </div>

            <div className="post-requirement-form">
              {renderStep()}
            </div>
          </>
        )}
      </div>

      {locationModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '16px'
          }}
          onClick={() => setLocationModal(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: '400px',
              width: '100%',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.18)',
              textAlign: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 700, color: '#111827' }}>
              {locationModal.title}
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: '14px', lineHeight: 1.5, color: '#4B5563' }}>
              {locationModal.message}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setLocationModal(null)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Select Manually
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocationModal(null);
                  handleUseCurrentLocation();
                }}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#059669',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
