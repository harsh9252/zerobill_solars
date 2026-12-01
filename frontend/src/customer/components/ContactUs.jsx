import React, { useState } from 'react';
import '../styles/ContactUs.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';
import CustomDropdown from '../../components/CustomDropdown';

const subjects = [
  { value: 'General Inquiry', label: 'General Inquiry' },
  { value: 'Order Issue', label: 'Order Issue' },
  { value: 'Payment Issue', label: 'Payment Issue' },
  { value: 'Installation Support', label: 'Installation Support' },
  { value: 'Technical Support', label: 'Technical Support' },
  { value: 'Other', label: 'Other' },
];

export default function ContactUs({ onBack }) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject || !description.trim()) return;
    console.log({ subject, description });
    // TODO: yahan API call karein
    setSubject('');
    setDescription('');
  };

  return (
    <div className="contact-container">
      {/* Header */}
      <div className="contact-header">
        <button className="contact-back-btn" onClick={onBack} type="button">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="contact-title">Contact Us</h1>
      </div>

      {/* Form */}
      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="contact-field">
          <label className="contact-label">Subject</label>
          <CustomDropdown
            options={subjects}
            placeholder="Select Subject"
            value={subject}
            onChange={(val) => setSubject(val)}
            variant="light"
          />
        </div>

        <div className="contact-field">
          <label className="contact-label" htmlFor="contact-description">Description</label>
          <textarea
            id="contact-description"
            className="contact-textarea"
            placeholder="Explain us here..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="contact-submit-btn"
          disabled={!subject || !description.trim()}
        >
          Submit
        </button>
      </form>
    </div>
  );
}