import React from 'react'
import '../assets/css/Testimonials.css'
import logo from '../assets/images/logo-2.png'

export default function Testimonials() {
  const testimonials = [
    {
      id: 1,
      image: '/testomonial-images/1.jpg',
      type: 'Commercial Rooftop',
      location: 'Delhi',
      capacity: '250 kW',
      quote: 'Zero Bills streamlined our vendor selection journey, allowing us to receive a variety of competitive bids from trusted solar providers.',
      name: 'Aarav Verma',
      role: 'Operations Supervisor'
    },
    {
      id: 2,
      image: '/testomonial-images/2.jpg',
      type: 'Commercial Rooftop',
      location: 'Delhi',
      capacity: '250 kW',
      quote: 'With Zero Bills, the vendor selection process was a breeze. We obtained numerous competitive offers from reputable solar companies.',
      name: 'Nisha Patel',
      role: 'Logistics Coordinator'
    },
    {
      id: 3,
      image: '/testomonial-images/1.jpg',
      type: 'Commercial Rooftop',
      location: 'Delhi',
      capacity: '250 kW',
      quote: 'Zero Bills streamlined our vendor selection journey, allowing us to receive a variety of competitive bids from trusted solar providers.',
      name: 'Aarav Verma',
      role: 'Operations Supervisor'
    },
    {
      id: 4,
      image: '/testomonial-images/2.jpg',
      type: 'Commercial Rooftop',
      location: 'Delhi',
      capacity: '250 kW',
      quote: 'With Zero Bills, the vendor selection process was a breeze. We obtained numerous competitive offers from reputable solar companies.',
      name: 'Nisha Patel',
      role: 'Logistics Coordinator'
    }
  ]

  return (
    <section className="testimonials" id="testimonials">
      <div className="testimonials-container">
        <div className="testimonials-header">
          <div className="testimonials-badge">
            <img src={logo} alt="ZeroBills Logo" className="badge-icon" />
            <span>WHAT OUR USERS SAY</span>
          </div>
          
          <h2 className="testimonials-title">
            Built On Transparency. Trusted By Users.
          </h2>
          
          <p className="testimonials-subtitle">
            See How Customers And Energy Partners Are Experiencing A Simpler, More Transparent Way To Buy And Deliver Renewable Energy.
          </p>
        </div>

        <div className="testimonials-slider">
          <div className="slider-track">
            {/* First set of testimonials */}
            {testimonials.map((testimonial) => (
              <div key={`first-${testimonial.id}`} className="testimonial-card">
                <div className="card-image">
                  <img src={testimonial.image} alt={testimonial.name} />
                  <div className="card-overlay">
                    <span className="card-type">{testimonial.type} • {testimonial.location}</span>
                    <span className="card-capacity">{testimonial.capacity}</span>
                  </div>
                </div>
                <div className="card-content">
                  <p className="card-quote">{testimonial.quote}</p>
                  <div className="card-author">
                    <div className="author-avatar">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div className="author-info">
                      <div className="author-name">{testimonial.name}</div>
                      <div className="author-role">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {/* Duplicate set for infinite loop */}
            {testimonials.map((testimonial) => (
              <div key={`second-${testimonial.id}`} className="testimonial-card">
                <div className="card-image">
                  <img src={testimonial.image} alt={testimonial.name} />
                  <div className="card-overlay">
                    <span className="card-type">{testimonial.type} • {testimonial.location}</span>
                    <span className="card-capacity">{testimonial.capacity}</span>
                  </div>
                </div>
                <div className="card-content">
                  <p className="card-quote">{testimonial.quote}</p>
                  <div className="card-author">
                    <div className="author-avatar">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div className="author-info">
                      <div className="author-name">{testimonial.name}</div>
                      <div className="author-role">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
