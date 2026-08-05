import React, { useState } from 'react';
import TrackCard from './TrackCard';
import ArtistCard from './ArtistCard';
import PlaylistCard from './PlaylistCard';
import Loader from './Loader';
import { getPlaylistTracks } from '../spotify';

const Dashboard = ({ 
  stats,         // { day: { tracks, artists }, week: { tracks, artists }, month: { tracks, artists } }
  playlists,     // array
  activeTrackId, 
  isPlaying, 
  onPlayToggle 
}) => {
  const [timeRange, setTimeRange] = useState('day'); // 'day', 'week', 'month'
  const [contentType, setContentType] = useState('tracks'); // 'tracks', 'artists', 'playlists'

  // Çalma listesi içi şarkı detayı state'leri
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [playlistTracks, setPlaylistTracks] = useState([]);
  const [loadingTracks, setLoadingTracks] = useState(false);
  const [errorTracks, setErrorTracks] = useState(null);

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
  };

  const handleContentTypeChange = (type) => {
    setContentType(type);
    // Sekme değiştiğinde çalma listesi detayı açıksa kapat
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
  } else {
    content = stats[timeRange]?.[contentType] || [];
  }

  const hasContent = content.length > 0;

  // Eğer çalma listesi seçilmişse çalma listesinin içini göster
  if (contentType === 'playlists' && selectedPlaylist) {
    return (
      <div className="tabs-container" style={{ animation: 'fadeIn 0.5s ease-out' }}>
        {/* Geri Dön Butonu ve Başlık */}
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
      {/* Üst Sekmeler: İçerik Türü */}
      <div className="tab-row" style={{ marginBottom: '0.5rem' }}>
        <button 
          className={`tab-btn ${contentType === 'tracks' ? 'active' : ''}`}
          onClick={() => handleContentTypeChange('tracks')}
        >
          🎵 En Çok Dinlenen Şarkılar
        </button>
        <button 
          className={`tab-btn ${contentType === 'artists' ? 'active' : ''}`}
          onClick={() => handleContentTypeChange('artists')}
        >
          🎤 En Çok Dinlenen Sanatçılar
        </button>
        <button 
          className={`tab-btn ${contentType === 'playlists' ? 'active' : ''}`}
          onClick={() => handleContentTypeChange('playlists')}
        >
          📂 Çalma Listeleri
        </button>
      </div>

      {/* Alt Sekmeler: Zaman Aralığı (Çalma listeleri seçilmediyse gösterilir) */}
      {contentType !== 'playlists' && (
        <div className="tab-row">
          <button 
            className={`tab-btn ${timeRange === 'day' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('day')}
          >
            24 Saat
          </button>
          <button 
            className={`tab-btn ${timeRange === 'week' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('week')}
          >
            7 Gün
          </button>
          <button 
            className={`tab-btn ${timeRange === 'month' ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('month')}
          >
            30 Gün
          </button>
        </div>
      )}

      {/* 30 Günlük İstatistikler İçin Küçük Bilgi Bildirimi */}
      {contentType !== 'playlists' && timeRange === 'month' && (
        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)', textAlign: 'center', marginTop: '0.5rem' }}>
          * Spotify API'si 30 günlük dinlemelerde resmi çalma sayısı vermez, sadece dinleme sıklığına göre sıralı getirir.
        </div>
      )}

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
          ) : contentType === 'artists' ? (
            <div className="results-grid">
              {content.map((artist, idx) => (
                <ArtistCard 
                  key={`${artist.id}-${idx}`}
                  artist={artist} 
                  rank={idx + 1}
                />
              ))}
            </div>
          ) : (
            <div className="results-grid">
              {content.map((playlist, idx) => (
                <PlaylistCard 
                  key={`${playlist.id}-${idx}`}
                  playlist={playlist}
                  onSelect={() => handlePlaylistSelect(playlist)}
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
                ? 'Herkese açık veya kütüphanenizde kayıtlı çalma listesi bulunmuyor.'
                : timeRange === 'day' || timeRange === 'week'
                  ? 'Spotify dinleme geçmişinizde bu aralıkta şarkı bulunamadı (Recently Played listesi kısıtlıdır). Biraz müzik dinledikten sonra tekrar deneyin!'
                  : 'Son 30 günde yeterli düzeyde müzik dinleme geçmişiniz oluşmamış görünüyor.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
