import React from 'react';

const TrackCard = ({ track, rank, activeTrackId, isPlaying, onPlayToggle }) => {
  const hasPreview = !!track.preview_url;
  const isCurrentPlaying = activeTrackId === track.id && isPlaying;
  
  const albumImage = track.album?.images && track.album.images.length > 0 
    ? track.album.images[track.album.images.length - 1].url // küçük boy resim
    : '';

  const artistNames = track.artists?.map(a => a.name).join(', ') || 'Bilinmeyen Sanatçı';
  const trackUrl = track.external_urls?.spotify;

  const handlePlayClick = () => {
    if (!hasPreview) return;
    onPlayToggle(track.id, track.preview_url);
  };

  return (
    <div className="track-card-row">
      <div className="track-rank">
        #{rank}
      </div>

      <div className="track-img-container">
        {albumImage ? (
          <img src={albumImage} alt={track.name} className="track-img" />
        ) : (
          <div style={{ width: '100%', height: '100%', background: '#282828' }}></div>
        )}
        
        {hasPreview ? (
          <div 
            className={`play-overlay ${isCurrentPlaying ? 'playing' : ''}`}
            onClick={handlePlayClick}
          >
            {isCurrentPlaying ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1"></rect>
                <rect x="14" y="4" width="4" height="16" rx="1"></rect>
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            )}
          </div>
        ) : (
          <div 
            className="play-overlay" 
            style={{ opacity: 0, cursor: 'default' }}
            title="Ses önizlemesi mevcut değil"
          ></div>
        )}
      </div>

      <div className="track-info">
        <h4 className="track-name" title={track.name}>{track.name}</h4>
        <p className="track-artists" title={artistNames}>{artistNames}</p>
      </div>

      <div className="track-meta">
        {track.played_at_relative && (
          <span className="track-count-badge" style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
            {track.played_at_relative}
          </span>
        )}
        
        {trackUrl && (
          <a 
            href={trackUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="spotify-link-icon"
            title="Spotify'da Dinle"
          >
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </a>
        )}
      </div>
    </div>
  );
};

export default TrackCard;
