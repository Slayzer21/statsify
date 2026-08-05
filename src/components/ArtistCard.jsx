import React from 'react';

const ArtistCard = ({ artist, rank }) => {
  const artistImage = artist.images && artist.images.length > 0 
    ? artist.images[0].url 
    : '';

  const artistUrl = artist.external_urls?.spotify;
  const genres = artist.genres && artist.genres.length > 0 
    ? artist.genres.slice(0, 2).join(', ') 
    : 'Müzik Sanatçısı';

  return (
    <div className="artist-card">
      <div className="artist-img-wrapper">
        {artistImage ? (
          <img src={artistImage} alt={artist.name} className="artist-img" />
        ) : (
          <div 
            className="artist-img" 
            style={{ 
              background: '#282828', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--color-text-subtle)',
              fontSize: '2rem',
              fontWeight: 'bold'
            }}
          >
            {artist.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="artist-rank-badge">
          #{rank}
        </div>
      </div>

      <h3 className="artist-name" title={artist.name}>{artist.name}</h3>
      <p className="artist-genres" title={artist.genres?.join(', ') || ''}>{genres}</p>

      {/* Eğer local hesaplamadan dinlenme adeti varsa göster */}
      {artist.play_count !== undefined ? (
        <span className="track-count-badge" style={{ marginBottom: '1rem' }}>
          {artist.play_count} şarkı dinlendi
        </span>
      ) : (
        /* Yoksa spotify popülaritesini göster */
        artist.popularity !== undefined && (
          <div className="popularity-container">
            <div className="popularity-label">
              <span>Popülarite</span>
              <span>%{artist.popularity}</span>
            </div>
            <div className="popularity-bar">
              <div 
                className="popularity-fill" 
                style={{ width: `${artist.popularity}%` }}
              ></div>
            </div>
          </div>
        )
      )}

      {artistUrl && (
        <a 
          href={artistUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="btn btn-secondary"
          style={{ width: '100%', borderRadius: '8px', padding: '0.5rem', fontSize: '0.85rem' }}
        >
          Spotify'da Gör
        </a>
      )}
    </div>
  );
};

export default ArtistCard;
