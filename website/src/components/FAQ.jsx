import React, { useState } from 'react'
import '../assets/css/FAQ.css'
import logo from '../assets/images/logo-2.png'

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(null)

  const faqs = [
    {
      question: 'What is Zero Bills?',
      answer: 'Zero Bills is a transparent AI-powered live-bidding marketplace for renewable energy projects. We connect customers with verified vendors, enabling them to compare real prices, brands, and timelines in an open bidding process.'
    },
    {
      question: 'How does live bidding work?',
      answer: 'Post your energy requirement once, and verified vendors compete in the open by submitting their bids. You can see all bids in real-time, compare offers, and choose the best option. Payments are handled milestone-by-milestone through our secure escrow system.'
    },
    {
      question: 'Are the vendors on Zero Bills verified?',
      answer: 'Yes, all vendors on our platform go through a rigorous verification process. We verify their credentials, experience, certifications, and past project performance to ensure you work with reliable professionals.'
    },
    {
      question: 'Do I have to pay to post a requirement?',
      answer: 'No, posting your requirements on Zero Bills is completely free. You only pay when you choose a vendor and the project begins, with payments released milestone-by-milestone through our escrow system.'
    },
    {
      question: 'How are payments handled?',
      answer: 'Payments are handled through our secure escrow system. You release payments milestone-by-milestone as the project progresses, ensuring that vendors are paid only when work is completed to your satisfaction.'
    }
  ]

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index)
  }

  return (
    <section className="faq" id="faqs">
      <div className="faq-container">
        <div className="faq-header">
          <div className="faq-badge">
            <img src={logo} alt="ZeroBills Logo" className="badge-icon" />
            <span>FREQUENTLY ASKED QUESTIONS</span>
          </div>
          <h2 className="faq-title">
            Questions? We've Got <span className="title-highlight">Answers.</span>
          </h2>
          <p className="faq-subtitle">
            Everything You Need To Know About Buying, Bidding, And Managing Renewable Energy Projects With Zero Bills.
          </p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className={`faq-item ${openIndex === index ? 'active' : ''}`}
            >
              <button 
                className="faq-question" 
                onClick={() => toggleFAQ(index)}
              >
                <span className="faq-question-text">{faq.question}</span>
                <svg 
                  className="faq-icon" 
                  width="24" 
                  height="24" 
                  viewBox="0 0 24 24" 
                  fill="none"
                >
                  <path 
                    d="M12 5v14M5 12h14" 
                    stroke="currentColor" 
                    strokeWidth="2" 
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              <div className={`faq-answer ${openIndex === index ? 'show' : ''}`}>
                <p>{faq.answer}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
