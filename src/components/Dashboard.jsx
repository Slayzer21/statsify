import React, { useState } from 'react';
import TrackCard from './TrackCard';
import ArtistCard from './ArtistCard';
import PlaylistCard from './PlaylistCard';
import Loader from './Loader';
import { getPlaylistTracks } from '../spotify';

const Dashboard = ({ 
  stats,             // { month: { tracks, artists }, sixMonths: { tracks, artists }, allTime: { tracks, artists } }
  recentlyPlayed,    // array
  playlists,         // array
  activeTrackId, 
  isPlaying, 
  onPlayToggle 
}) => {
  const [timeRange, setTimeRange] = useState('recent'); // 'recent', 'month', 'sixMonths', 'allTime'
  const [contentType, setContentType] = useState('tracks'); // 'tracks', 'artists', 'playlists'

  // Çalma listesi içi şarkı detayı state'leri
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [playlistTracks, setPlaylistTracks] = useState([]);
  const [loadingTracks, setLoadingTracks] = useState(false);
  const [errorTracks, setErrorTracks] = useState(null);

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
    // Eğer "Son Çalınanlar" sekmesi seçildiyse türü mecburen "Şarkılar" yapıyoruz
    if (range === 'recent') {
      setContentType('tracks');
    }
  };

  const handleContentTypeChange = (type) => {
    setContentType(type);
    setSelectedPlaylist(null);
    setPlaylistTracks([]);
  };

  const handlePlaylistSelect = async (playlist) => {
    setSelectedPlaylist(playlist);
    setLoadingTracks(true);
    setErrorTracks(null);

    try {
      const tracks = await getPlaylistTracks(playlist.id);
      setPlaylistTracks(tracks);
    } catch (err) {
      console.error("Çalma listesi şarkıları çekilemedi:", err);
      setErrorTracks("Şarkılar listelenirken bir hata oluştu: " + err.message);
    } finally {
      setLoadingTracks(false);
    }
  };

  const handleBackToPlaylists = () => {
    setSelectedPlaylist(null);
    setPlaylistTracks([]);
  };

  // Geçerli içeriği belirleme
  let content = [];
  if (contentType === 'playlists') {
    content = playlists || [];
  } else if (timeRange === 'recent') {
    content = recentlyPlayed || [];
  } else {
    content = stats[timeRange]?.[contentType] || [];
  }

  const hasContent = content.length > 0;

  // Eğer çalma listesi detayı açık ise
  if (contentType === 'playlists' && selectedPlaylist) {
    return (
      <div className="tabs-container" style={{ animation: 'fadeIn 0.5s ease-out' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleBackToPlaylists} style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
            ← Çalma Listelerine Dön
          </button>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>
            📁 {selectedPlaylist.name}
          </h3>
          <span className="track-count-badge">{selectedPlaylist.tracks?.total || 0} Şarkı</span>
        </div>

        {errorTracks && (
          <div className="error-message">
            <span>{errorTracks}</span>
          </div>
        )}

        {loadingTracks ? (
          <Loader message="Çalma listesindeki şarkılar yükleniyor..." />
        ) : playlistTracks.length > 0 ? (
          <div className="track-list-layout">
            {playlistTracks.map((track, idx) => (
              <TrackCard 
                key={`${track.id}-${idx}`}
                track={track} 
                rank={idx + 1}
                activeTrackId={activeTrackId}
                isPlaying={isPlaying}
                onPlayToggle={onPlayToggle}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state glass-panel">
            <h3>Çalma Listesi Boş</h3>
            <p style={{ marginTop: '0.5rem' }}>Bu çalma listesinde henüz hiç şarkı bulunmuyor.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="tabs-container">
      {/* Üst Sekmeler: Zaman Aralığı (Çalma listesi seçilmemişse gösterilir) */}
      {contentType !== 'playlists' && (
        <div className="tab-row" style={{ alignSelf: 'center', marginBottom: '0.5rem' }}>
          <button 
            className={`tab-btn ${timeRange === 'recent' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('recent')}
          >
            ⏱️ Son Çalınanlar
          </button>
          <button 
            className={`tab-btn ${timeRange === 'month' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('month')}
          >
            Son 1 Ay
          </button>
          <button 
            className={`tab-btn ${timeRange === 'sixMonths' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('sixMonths')}
          >
            Son 6 Ay
          </button>
          <button 
            className={`tab-btn ${timeRange === 'allTime' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('allTime')}
          >
            Tüm Zamanlar
          </button>
        </div>
      )}

      {/* Alt Sekmeler: İçerik Türü (Sadece istatistikler açıkken ve "Son Çalınanlar" sekmesi seçili değilken gösterilir) */}
      <div className="tab-row" style={{ alignSelf: 'center' }}>
        {timeRange !== 'recent' && (
          <>
            <button 
              className={`tab-btn ${contentType === 'tracks' ? 'active' : ''}`}
              onClick={() => handleContentTypeChange('tracks')}
            >
              🎵 Şarkılar
            </button>
            <button 
              className={`tab-btn ${contentType === 'artists' ? 'active' : ''}`}
              onClick={() => handleContentTypeChange('artists')}
            >
              🎤 Sanatçılar
            </button>
          </>
        )}
        <button 
          className={`tab-btn ${contentType === 'playlists' ? 'active' : ''}`}
          onClick={() => handleContentTypeChange('playlists')}
        >
          📂 Çalma Listeleri
        </button>
      </div>

      {/* İçerik Gösterimi */}
      <div style={{ marginTop: '2rem' }}>
        {hasContent ? (
          contentType === 'tracks' ? (
            <div className="track-list-layout">
              {content.map((track, idx) => (
                <TrackCard 
                  key={`${track.id}-${idx}`}
                  track={track} 
                  rank={idx + 1}
                  activeTrackId={activeTrackId}
                  isPlaying={isPlaying}
                  onPlayToggle={onPlayToggle}
                />
              ))}
            </div>
          ) : (
            <div className="results-grid">
              {content.map((artist, idx) => (
                <ArtistCard 
                  key={`${artist.id}-${idx}`}
                  artist={artist} 
                  rank={idx + 1}
                />
              ))}
            </div>
          )
        ) : (
          <div className="empty-state glass-panel">
            <svg 
              width="48" 
              height="48" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="1.5"
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <h3>Gösterilecek Veri Bulunamadı</h3>
            <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
              {contentType === 'playlists' 
                ? 'Kütüphanenizde kayıtlı çalma listesi bulunmuyor.'
                : timeRange === 'recent'
                  ? 'Son çalma geçmişiniz alınamadı. Biraz müzik dinledikten sonra sayfayı yenileyin!'
                  : 'Seçilen zaman aralığında dinleme geçmişiniz bulunmuyor.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
