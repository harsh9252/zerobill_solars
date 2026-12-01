import React from 'react';
import '../styles/TermsConditions.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
// Asli Terms & Conditions ka text yahan daalein (har item ek paragraph hai)
const paragraphs = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce aliquam malesuada velit, sit amet ornare purus ullamcorper ac. Sed a ligula non purus fermentum feugiat. Proin posuere turpis quam, ac auctor est convallis et. Maecenas eleifend felis ligula, non suscipit arcu pellentesque cursus. Ut dignissim nisi dictum justo elementum blandit. Ut leo nunc, dictum at malesuada maximus, scelerisque eu ligula.',
  'Duis risus sapien, placerat eu maximus sed, gravida in mi. Nullam suscipit leo non enim imperdiet aliquam. Sed cursus, dui auctor tempus sagittis, ipsum leo sagittis velit, at fermentum velit orci in risus. Praesent viverra egestas tempus. Vivamus placerat velit est, vel malesuada velit fringilla nec. Proin enim lacus, gravida ut mi a, laoreet accumsan nulla.',
  'Aliquam erat volutpat. Nullam mollis pellentesque semper. Nullam ac ligula nunc. Suspendisse potenti. Sed mollis sem sit amet sapien varius porta. Aliquam in blandit quam. Cras eleifend turpis vel enim fermentum maximus. Quisque nisi mauris, mattis scelerisque viverra eu, sagittis eu ipsum. Aenean eget hendrerit justo.',
];

export default function TermsConditions({ onBack }) {
  return (
    <div className="terms-container">
      {/* Header */}
      <div className="terms-header">
        <button className="terms-back-btn" onClick={onBack} type="button">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="terms-title">Terms &amp; Conditions</h1>
      </div>

      {/* Content */}
      <div className="terms-content">
        {paragraphs.map((text, index) => (
          <p key={index} className="terms-paragraph">{text}</p>
        ))}
      </div>
    </div>
  );
}