import React from 'react';
import { logout } from '../spotify';

const Header = ({ user, onLogout }) => {
  const userImageUrl = user?.images && user.images.length > 0 ? user.images[0].url : '';
  const displayName = user?.display_name || 'Spotify Kullanıcısı';

  const handleLogoutClick = () => {
    logout();
    onLogout();
  };

  return (
    <header className="main-header glass-panel">
      <div className="logo-container">
        <svg 
          width="32" 
          height="32" 
          viewBox="0 0 24 24" 
          fill="currentColor"
        >
          <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.565.387-.86.207-2.377-1.454-5.37-1.783-8.893-.982-.336.076-.67-.135-.747-.472-.076-.336.135-.67.472-.747 3.852-.878 7.144-.506 9.822 1.135.295.18.387.565.207.86zm1.225-2.72c-.227.367-.707.487-1.074.26-2.72-1.672-6.87-2.157-10.075-1.183-.413.125-.847-.107-.972-.52-.125-.413.107-.847.52-.972 3.666-1.112 8.243-.57 11.343 1.338.367.227.487.707.26 1.074zm.106-2.833C14.384 8.78 9.384 8.614 6.497 9.49c-.485.147-.996-.128-1.144-.613-.147-.485.128-.996.613-1.144 3.32-.992 8.83-.807 12.83 1.57.437.26.58.82.32 1.257-.26.437-.82.58-1.257.32z"/>
        </svg>
        <span>Statsify</span>
      </div>

      {user && (
        <div className="user-profile-widget">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {userImageUrl ? (
              <img 
                src={userImageUrl} 
                alt={displayName} 
                className="user-avatar" 
              />
            ) : (
              <div 
                className="user-avatar" 
                style={{ 
                  backgroundColor: 'var(--color-spotify)', 
                  color: '#000', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '1rem'
                }}
              >
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="user-name">{displayName}</span>
          </div>

          <button className="btn btn-danger" onClick={handleLogoutClick}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            Çıkış Yap
          </button>
        </div>
      )}
    </header>
  );
};

export default Header;
