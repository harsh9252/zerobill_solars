import React from 'react'
import '../assets/css/Stats.css'

export default function Stats() {
  const projects = [
    { title: 'Solar+Battery Ghaziabad-7bdis-Closes-2d'},
    { title: '1 MW Industrial-Pune-ESCO/PPA-3 EPCs Competing', status: '' },
    { title: 'kWh BESS Gurugram-Bid 1.91₹/kWh Today', status: '' },
    { title: '+12 KW Solar+Battery Ghaziab', status: '' },
  ]

  // Duplicate projects for seamless loop
  const allProjects = [...projects, ...projects]

  return (
    <section className="stats">
      <div className="stats-marquee">
        <div className="stats-container">
          {allProjects.map((project, index) => (
            <div key={index} className="project-item">
              <span className="project-text">{project.title}</span>
              {project.status && <span className="project-status">{project.status}</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
