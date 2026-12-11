import React, { useState } from 'react';
import '../styles/ContactUs.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';
import { createSupportTicket } from '../../api/issues';

const subjects = [
  'General Inquiry',
  'Order Issue',
  'Payment Issue',
  'Installation Support',
  'Technical Support',
  'Other',
];

export default function ContactUs({ onBack }) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject || !description.trim() || submitting) return;
    try {
      setSubmitting(true);
      setError('');
      const res = await createSupportTicket({
        subject,
        message: description.trim(),
      });
      setSubmittedTicket(res?.id || true);
      setSubject('');
      setDescription('');
    } catch (err) {
      setError(err.message || 'Failed to submit inquiry');
    } finally {
      setSubmitting(false);
    }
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
        {submittedTicket && (
          <div style={{ padding: '12px', borderRadius: '8px', background: '#E6F4EC', color: '#007E3E', fontSize: '13px', marginBottom: '12px' }}>
            Your support request {typeof submittedTicket === 'number' ? `(#${submittedTicket}) ` : ''}has been submitted. Our team will get back to you soon.
          </div>
        )}
        {error && (
          <div style={{ padding: '12px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px', marginBottom: '12px' }}>
            {error}
          </div>
        )}
        <div className="contact-field">
          <label className="contact-label" htmlFor="contact-subject">Subject</label>
          <select
            id="contact-subject"
            className={`contact-select ${subject ? 'has-value' : ''}`}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="" disabled>Select Subject</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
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
          disabled={!subject || !description.trim() || submitting}
        >
          {submitting ? 'Submitting...' : 'Submit'}
        </button>
      </form>
    </div>
  );
}