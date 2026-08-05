import React, { useState } from 'react';

const ProfileInput = ({ onSearch, isLoading }) => {
  const [profileUrl, setProfileUrl] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!profileUrl.trim()) return;
    onSearch(profileUrl.trim());
  };

  return (
    <div className="search-container">
      <form onSubmit={handleSubmit} className="search-box glass-panel">
        <input 
          type="text" 
          placeholder="Spotify profil linki yapıştırın (Örn: https://open.spotify.com/.../user/12345)"
          value={profileUrl}
          onChange={(e) => setProfileUrl(e.target.value)}
          disabled={isLoading}
        />
        <button 
          type="submit" 
          className="btn btn-primary"
          disabled={isLoading || !profileUrl.trim()}
        >
          {isLoading ? (
            <span className="spinner" style={{ width: '16px', height: '16px', borderThickness: '2px' }}></span>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          )}
          Profil Sorgula
        </button>
      </form>
    </div>
  );
};

export default ProfileInput;
