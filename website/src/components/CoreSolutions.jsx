import React, { useState } from 'react'
import '../assets/css/CoreSolutions.css'

export default function CoreSolutions() {
  const [currentSlide, setCurrentSlide] = useState(0)

  const solutions = [
    {
      id: '01',
      title: 'Solar',
      description: 'Everything you need to source, compare, and manage renewable energy projects with confidence.',
      image: '/about-images/1.jpg',
      bgColor: 'rgba(139, 149, 158, 0.7)'
    },
    {
      id: '02',
      title: 'Wind',
      description: 'Small wind and wind-solar hybrid systems for high-wind sites, with the same open bidding and escrow protection.',
      image: '/about-images/4.png',
      bgColor: '#d4f4d4',
    },
    {
      id: '03',
      title: 'Battery',
      description: 'Standalone BESS or integrated with existing plants. Use our marketplace for the best deals.',
      image: '/about-images/3.jpg',
      bgColor: 'rgba(100, 120, 80, 0.7)'
    },
    {
      id: '04',
      title: 'Hydro',
      description: 'Small-scale hydroelectric systems for streams and rivers. Get competitive bids from verified installers.',
      image: '/about-images/2.jpg',
      bgColor: 'rgba(100, 140, 180, 0.7)'
    }
  ]

  // Create infinite loop by duplicating solutions array
  const infiniteSolutions = [...solutions, ...solutions, ...solutions]

  const nextSlide = () => {
    setCurrentSlide((prev) => {
      const next = prev + 1
      // Reset to middle set when reaching the end
      if (next >= solutions.length * 2) {
        setTimeout(() => setCurrentSlide(solutions.length), 0)
        return next
      }
      return next
    })
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => {
      const previous = prev - 1
      // Reset to middle set when reaching the start
      if (previous < solutions.length) {
        setTimeout(() => setCurrentSlide(solutions.length * 2 - 1), 0)
        return previous
      }
      return previous
    })
  }

  return (
    <section className="core-solutions">
      <div className="core-solutions-container">
        <div className="solutions-left">
          <div className="solutions-text">
            <h2 className="solutions-title">Core Solutions</h2>
            <p className="solutions-subtitle">
              Everything you need to source, compare,
              and manage renewable energy projects
              with confidence.
            </p>
          </div>
          
          <div className="solutions-nav">
            <button className="nav-btn prev" onClick={prevSlide}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button className="nav-btn next" onClick={nextSlide}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="solutions-right">
          <div className="solutions-carousel">
            <div 
              className="solutions-track" 
              style={{ transform: `translateX(-${currentSlide * (100 / 3)}%)` }}
            >
              {infiniteSolutions.map((solution, index) => (
                <div 
                  key={`${solution.id}-${index}`} 
                  className="solution-card"
                  style={{ backgroundColor: solution.bgColor }}
                >
                  {solution.image && (
                    <div className="card-image">
                      <img src={solution.image} alt={solution.title} />
                    </div>
                  )}
                  
                  {solution.showIcon && (
                    <div className="card-icon-container">
                      <svg className="wind-icon" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M50 20 L50 50 M50 50 L65 30 M50 50 L75 50 M50 50 L60 70 M50 50 L50 80 M50 50 L40 70 M50 50 L25 50 M50 50 L35 30" 
                          stroke="#0dab3a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        <ellipse cx="35" cy="30" rx="8" ry="12" fill="#0dab3a"/>
                        <ellipse cx="65" cy="30" rx="8" ry="12" fill="#0dab3a"/>
                        <ellipse cx="75" cy="50" rx="12" ry="8" fill="#0dab3a"/>
                        <ellipse cx="60" cy="70" rx="12" ry="8" fill="#0dab3a"/>
                        <ellipse cx="40" cy="70" rx="12" ry="8" fill="#0dab3a"/>
                        <ellipse cx="25" cy="50" rx="12" ry="8" fill="#0dab3a"/>
                        <circle cx="50" cy="50" r="6" fill="#0dab3a"/>
                      </svg>
                    </div>
                  )}
                  
                  <div className="card-content">
                    <h3 className="card-number-title">{solution.id}. {solution.title}</h3>
                    <p className="card-description">{solution.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
