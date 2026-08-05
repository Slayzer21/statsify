import React, { useState, useEffect, useRef } from 'react';
import { 
  getClientId, 
  setClientId, 
  loginWithSpotify, 
  handleAuthCallback, 
  getAccessToken,
  getMyProfile,
  getMyPlaylists,
  getTopTracksShortTerm,
  getTopArtistsShortTerm,
  getTopTracksMediumTerm,
  getTopArtistsMediumTerm,
  getTopTracksLongTerm,
  getTopArtistsLongTerm,
  getRecentlyPlayed,
  getUserPlaylists,
  logout
} from './spotify';

import Header from './components/Header';
import ProfileInput from './components/ProfileInput';
import Dashboard from './components/Dashboard';
import Loader from './components/Loader';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [error, setError] = useState(null);
  
  // Kullanıcı bilgileri ve istatistikleri
  const [user, setUser] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  const [stats, setStats] = useState({
    month: { tracks: [], artists: [] },
    sixMonths: { tracks: [], artists: [] },
    allTime: { tracks: [], artists: [] }
  });

  // Arama sonuçları
  const [searchedUser, setSearchedUser] = useState(null);
  const [searchedPlaylists, setSearchedPlaylists] = useState([]);

  // Audio oynatıcı state'leri
  const [activeTrackId, setActiveTrackId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  // Sayfa yüklenme kontrolü
  useEffect(() => {
    const initAuth = async () => {
      setLoading(true);
      setError(null);

      try {
        // Callback'ten mi geliyoruz kontrolü (?code=...)
        const code = new URLSearchParams(window.location.search).get('code');
        if (code) {
          const token = await handleAuthCallback();
          if (token) {
            setIsLoggedIn(true);
            await fetchAllData();
          } else {
            setError("Spotify'dan doğrulama kodu alınamadı.");
          }
        } else {
          // Mevcut token var mı kontrolü
          const token = await getAccessToken();
          if (token) {
            setIsLoggedIn(true);
            await fetchAllData();
          }
        }
      } catch (err) {
        console.error("Giriş hatası:", err);
        setError(err.message || "Giriş işlemi sırasında beklenmeyen bir hata oluştu.");
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Tüm kullanıcı verilerini çek
  const fetchAllData = async () => {
    try {
      // 1. Profil bilgilerini çek
      const profile = await getMyProfile();
      setUser(profile);

      // 2. Çalma listelerini çek
      const myPlaylists = await getMyPlaylists();
      setPlaylists(myPlaylists);

      // 3. Son çalınanları çek
      const recent = await getRecentlyPlayed();
      setRecentlyPlayed(recent);

      // 4. Son 1 Ay verilerini çek
      const monthTracks = await getTopTracksShortTerm();
      const monthArtists = await getTopArtistsShortTerm();

      // 5. Son 6 Ay verilerini çek
      const sixMonthTracks = await getTopTracksMediumTerm();
      const sixMonthArtists = await getTopArtistsMediumTerm();

      // 6. Tüm Zamanlar verilerini çek
      const allTimeTracks = await getTopTracksLongTerm();
      const allTimeArtists = await getTopArtistsLongTerm();

      setStats({
        month: {
          tracks: monthTracks,
          artists: monthArtists
        },
        sixMonths: {
          tracks: sixMonthTracks,
          artists: sixMonthArtists
        },
        allTime: {
          tracks: allTimeTracks,
          artists: allTimeArtists
        }
      });
    } catch (err) {
      console.error("Veri çekme hatası:", err);
      setError("Verileriniz çekilirken bir hata oluştu: " + err.message);
    }
  };

  // Giriş yap
  const handleLoginClick = async () => {
    setError(null);
    try {
      // Giriş işlemini başlat (Bizi Spotify authorize sayfasına atacak)
      await loginWithSpotify();
    } catch (err) {
      setError(err.message);
    }
  };

  // Profil arama
  const handleSearchProfile = async (profileUrlOrId) => {
    setLoadingSearch(true);
    setError(null);
    try {
      const data = await getUserPlaylists(profileUrlOrId);
      setSearchedUser(data.profile);
      setSearchedPlaylists(data.playlists);
    } catch (err) {
      console.error("Profil arama hatası:", err);
      setError("Profil bulunamadı veya profil bilgileri çekilemedi: " + err.message);
    } finally {
      setLoadingSearch(false);
    }
  };

  // Ses önizleme oynatma/durdurma
  const handlePlayToggle = (trackId, previewUrl) => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onEnded = () => {
        setIsPlaying(false);
        setActiveTrackId(null);
      };
    }

    // Eğer aynı şarkı çalıyorsa durdur
    if (activeTrackId === trackId && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    // Başka bir şarkı çalıyorsa durdur ve yenisini yükle
    audioRef.current.pause();
    audioRef.current.src = previewUrl;
    
    audioRef.current.play()
      .then(() => {
        setActiveTrackId(trackId);
        setIsPlaying(true);
      })
      .catch(err => {
        console.error("Ses oynatılamadı:", err);
        setError("Müzik önizlemesi oynatılamadı. Spotify bu şarkı için önizleme sağlamıyor olabilir.");
      });

    // Bittiğinde state'i sıfırla
    audioRef.current.onended = () => {
      setIsPlaying(false);
      setActiveTrackId(null);
    };
  };

  // Çıkış yapıldığında state sıfırlama
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
    setPlaylists([]);
    setRecentlyPlayed([]);
    setStats({
      month: { tracks: [], artists: [] },
      sixMonths: { tracks: [], artists: [] },
      allTime: { tracks: [], artists: [] }
    });
    setSearchedUser(null);
    setSearchedPlaylists([]);
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      setActiveTrackId(null);
    }
  };

  // Arama modundan çıkış
  const handleClearSearch = () => {
    setSearchedUser(null);
    setSearchedPlaylists([]);
  };

  if (loading) {
    return (
      <div className="app-container">
        <Loader message="Spotify hesabınız doğrulanıyor ve istatistikler yükleniyor..." />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Üst Kısım */}
      <Header user={user} onLogout={handleLogout} />

      {error && (
        <div className="error-message">
          <span>{error}</span>
          <button className="error-close" onClick={() => setError(null)}>&times;</button>
        </div>
      )}

      {isLoggedIn ? (
        <>
          {/* Arama Barı (Kullanıcı giriş yaptıktan sonra başka birini aratabilir) */}
          <ProfileInput onSearch={handleSearchProfile} isLoading={loadingSearch} />

          {/* Sorgulanan Profil Gösterimi */}
          {searchedUser ? (
            <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
              <div className="searched-profile-card glass-panel">
                {searchedUser.images && searchedUser.images.length > 0 ? (
                  <img 
                    src={searchedUser.images[0].url} 
                    alt={searchedUser.display_name} 
                    className="searched-profile-avatar" 
                  />
                ) : (
                  <div className="searched-profile-avatar" style={{ backgroundColor: '#282828', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>👤</div>
                )}
                <div className="searched-profile-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <h2>{searchedUser.display_name}</h2>
                    <span className="track-count-badge">Sorgulanan Profil</span>
                  </div>
                  <p>Kullanıcı ID: {searchedUser.id} {searchedUser.followers && `| Takipçi: ${searchedUser.followers.total}`}</p>
                  
                  <button 
                    className="btn btn-secondary" 
                    onClick={handleClearSearch}
                    style={{ marginTop: '0.75rem', padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                  >
                    Kendi İstatistiklerime Dön
                  </button>
                </div>
              </div>

              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                📂 Kullanıcının Çalma Listeleri ({searchedPlaylists.length})
              </h3>
              
              <Dashboard 
                stats={{}} 
                playlists={searchedPlaylists} 
                activeTrackId={activeTrackId}
                isPlaying={isPlaying}
                onPlayToggle={handlePlayToggle}
              />
            </div>
          ) : (
            /* Kendi İstatistikleri Paneli */
            <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
              <Dashboard 
                stats={stats} 
                recentlyPlayed={recentlyPlayed}
                playlists={playlists} 
                activeTrackId={activeTrackId}
                isPlaying={isPlaying}
                onPlayToggle={handlePlayToggle}
              />
            </div>
          )}
        </>
      ) : (
        /* Giriş Ekranı (Landing Page) */
        <div className="login-screen">
          <div className="login-logo">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.565.387-.86.207-2.377-1.454-5.37-1.783-8.893-.982-.336.076-.67-.135-.747-.472-.076-.336.135-.67.472-.747 3.852-.878 7.144-.506 9.822 1.135.295.18.387.565.207.86zm1.225-2.72c-.227.367-.707.487-1.074.26-2.72-1.672-6.87-2.157-10.075-1.183-.413.125-.847-.107-.972-.52-.125-.413.107-.847.52-.972 3.666-1.112 8.243-.57 11.343 1.338.367.227.487.707.26 1.074zm.106-2.833C14.384 8.78 9.384 8.614 6.497 9.49c-.485.147-.996-.128-1.144-.613-.147-.485.128-.996.613-1.144 3.32-.992 8.83-.807 12.83 1.57.437.26.58.82.32 1.257-.26.437-.82.58-1.257.32z"/>
            </svg>
            <span>Statsify</span>
          </div>
          <h2 className="login-subtitle">
            Spotify müzik alışkanlıklarını keşfet. Son çalınan şarkılarını, son 1 ay, 6 ay ve tüm zamanlardaki en çok dinlediğin şarkı ve sanatçıları anında gör!
          </h2>

          <div className="client-id-config glass-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
            <h3 style={{ justifyContent: 'center', marginBottom: '1rem' }}>🎉 Başlamaya Hazır!</h3>
            <p style={{ marginBottom: '2rem', fontSize: '1rem' }}>
              Spotify hesabınızı güvenli bir şekilde bağlayarak son çalınanlarınızı, son 1 ay, 6 ay ve tüm zamanlardaki favori müziklerinizi keşfedin.
            </p>
            
            <button 
              onClick={handleLoginClick} 
              className="btn btn-primary" 
              style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '0.5rem' }}>
                <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.565.387-.86.207-2.377-1.454-5.37-1.783-8.893-.982-.336.076-.67-.135-.747-.472-.076-.336.135-.67.472-.747 3.852-.878 7.144-.506 9.822 1.135.295.18.387.565.207.86zm1.225-2.72c-.227.367-.707.487-1.074.26-2.72-1.672-6.87-2.157-10.075-1.183-.413.125-.847-.107-.972-.52-.125-.413.107-.847.52-.972 3.666-1.112 8.243-.57 11.343 1.338.367.227.487.707.26 1.074zm.106-2.833C14.384 8.78 9.384 8.614 6.497 9.49c-.485.147-.996-.128-1.144-.613-.147-.485.128-.996.613-1.144 3.32-.992 8.83-.807 12.83 1.57.437.26.58.82.32 1.257-.26.437-.82.58-1.257.32z"/>
              </svg>
              Spotify ile Giriş Yap
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem', width: '100%', marginTop: '3rem' }}>
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <span style={{ fontSize: '1.5rem' }}>⏱️</span>
              <h4 style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '0.95rem' }}>Son Çalınanlar</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Son dinlediğiniz 50 şarkının geçmişi</p>
            </div>
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <span style={{ fontSize: '1.5rem' }}>📅</span>
              <h4 style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '0.95rem' }}>Aylık İstatistik</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Son 30 gündeki popüler tercihleriniz</p>
            </div>
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🔥</span>
              <h4 style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '0.95rem' }}>6 Aylık İstatistik</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Son 6 aydaki favori şarkı ve sanatçılar</p>
            </div>
            <div className="glass-panel" style={{ padding: '1rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🔍</span>
              <h4 style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '0.95rem' }}>Tüm Zamanlar</h4>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Spotify profilinizin tüm zamanlardaki enleri</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
