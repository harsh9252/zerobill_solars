import React, { useEffect, useRef } from 'react'
import '../assets/css/About.css'
import logo from '../assets/images/logo-2.png'

export default function About() {
  const textRef = useRef(null)

  // Scroll karne par text left-to-right (line by line) grey se dark hota jaata hai
  useEffect(() => {
    const el = textRef.current
    if (!el) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0

    const update = () => {
      frame = 0

      // Animation nahi chahiye to poora text dark dikhao
      if (reduceMotion) {
        el.style.setProperty('--reveal', '100%')
        return
      }

      const vh = window.innerHeight
      const { top, height } = el.getBoundingClientRect()

      const startY = vh * 0.85 // text ka top yahan aaye to reveal shuru (0%)
      const endY = vh * 0.45   // text ka bottom yahan pahunche to poora dark (100%)

      const progress = (startY - top) / (startY - endY + height)
      const clamped = Math.min(1, Math.max(0, progress))
      el.style.setProperty('--reveal', `${(clamped * 100).toFixed(1)}%`)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    // capture: true -> window ya kisi bhi inner container ka scroll pakad lega
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', onScroll)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <section className="about">
      <div className="about-container">
        <div className="about-header">
          <div className="about-badge">
            <img src={logo} alt="ZeroBills Logo" className="badge-icon" />
            <span className="badge-text">About Zero Bills</span>
          </div>
        </div>

        <div className="about-content">
          <h2 className="about-title">
            <span className="about-text" ref={textRef}>
              We’re building a more transparent & efficient energy{' '}
              <img src="/about-images/1.jpg" alt="Solar panels" className="inline-image" />
              {' '}marketplace, making it easier for businesses and customers to adopt clean energy{' '}
              <img src="/about-images/2.jpg" alt="Battery storage" className="inline-image" />
              {' '}by connecting them with verified vendors, competitive pricing, and secure project execution.
            </span>
          </h2>
        </div>
      </div>
    </section>
  )
}