import React from 'react';

const PlaylistCard = ({ playlist, onSelect }) => {
  const coverImage = playlist.images && playlist.images.length > 0 
    ? playlist.images[0].url 
    : '';

  const playlistUrl = playlist.external_urls?.spotify;
  const ownerName = playlist.owner?.display_name || 'Spotify';
  const trackCount = playlist.tracks?.total || 0;

  return (
    <div className="playlist-card" onClick={onSelect} style={{ cursor: 'pointer' }}>
      <div className="playlist-cover-wrapper">
        {coverImage ? (
          <img src={coverImage} alt={playlist.name} className="playlist-cover" />
        ) : (
          <div 
            className="playlist-cover" 
            style={{ 
              background: '#282828', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--color-text-subtle)',
              fontSize: '2rem'
            }}
          >
            🎵
          </div>
        )}
      </div>

      <h4 className="playlist-name" title={playlist.name}>{playlist.name}</h4>
      <p className="playlist-owner">Oluşturan: {ownerName}</p>
      <p className="playlist-tracks-count">{trackCount} şarkı</p>

      {playlistUrl && (
        <a 
          href={playlistUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="btn btn-secondary"
          onClick={(e) => e.stopPropagation()}
          style={{ width: '100%', borderRadius: '8px', padding: '0.5rem', fontSize: '0.85rem', marginTop: '1rem' }}
        >
          Spotify'da Aç
        </a>
      )}
    </div>
  );
};

export default PlaylistCard;
