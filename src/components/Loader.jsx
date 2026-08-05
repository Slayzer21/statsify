import React from 'react';

const Loader = ({ message = "Yükleniyor..." }) => {
  return (
    <div className="loader-container">
      <div className="spinner"></div>
      <p style={{ 
        fontFamily: 'var(--font-display)', 
        color: 'var(--color-text-muted)',
        fontSize: '1rem',
        fontWeight: '500'
      }}>
        {message}
      </p>
    </div>
  );
};

export default Loader;
