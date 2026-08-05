// Spotify API ve OAuth (PKCE) Yardımcı Katmanı

// Client ID'yi alır (Öncelikli olarak kullanıcının tanımladığı hardcoded Client ID'yi döner)
export const getClientId = () => {
  return '63643184fb4544e387944c68c30482a6';
};

export const setClientId = (clientId) => {
  // Hardcoded kullandığımız için local storage ihtiyacı kalmadı, boş kalabilir.
};

// Redirect URI dinamik olarak sitenin bulunduğu origin (kök dizin) seçilir.
// Bu sayede hem localhost'ta hem de Netlify üzerinde hiçbir kod değişikliği gerekmez!
export const getRedirectUri = () => {
  return window.location.origin + '/';
};

const SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-top-read',
  'user-read-recently-played',
  'playlist-read-private',
  'playlist-read-collaborative'
].join(' ');

// PKCE için rastgele karakter dizisi oluşturucu
const generateRandomString = (length) => {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return values.reduce((acc, x) => acc + possible[x % possible.length], "");
};

// SHA-256 hashleme fonksiyonu
const sha256 = async (plain) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return window.crypto.subtle.digest('SHA-256', data);
};

// Base64url formatlama
const base64urlencode = (a) => {
  return btoa(String.fromCharCode(...new Uint8Array(a)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// Giriş akışını başlatan fonksiyon
export const loginWithSpotify = async () => {
  const clientId = getClientId();
  if (!clientId) {
    throw new Error("Client ID bulunamadı. Lütfen önce geçerli bir Spotify Client ID girin.");
  }

  const codeVerifier = generateRandomString(64);
  localStorage.setItem('spotify_code_verifier', codeVerifier);

  const hashed = await sha256(codeVerifier);
  const codeChallenge = base64urlencode(hashed);

  const authUrl = new URL("https://accounts.spotify.com/authorize");
  const params = {
    response_type: 'code',
    client_id: clientId,
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    redirect_uri: getRedirectUri(),
  };

  authUrl.search = new URLSearchParams(params).toString();
  window.location.href = authUrl.toString();
};

// Authorization Code'u Access Token ile takas eden fonksiyon
export const handleAuthCallback = async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');
  if (!code) return null;

  const codeVerifier = localStorage.getItem('spotify_code_verifier');
  const clientId = getClientId();

  if (!codeVerifier || !clientId) {
    console.error("Giriş doğrulaması için gereken bilgiler eksik.");
    return null;
  }

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: getRedirectUri(),
        code_verifier: codeVerifier,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error_description || "Token alınamadı.");
    }

    const data = await response.json();
    saveTokens(data);

    // URL'deki code parametresini temizle
    window.history.replaceState({}, document.title, window.location.pathname);
    return data.access_token;
  } catch (error) {
    console.error("Token takas hatası:", error);
    throw error;
  }
};

// Jetonları kaydet
const saveTokens = (data) => {
  localStorage.setItem('spotify_access_token', data.access_token);
  if (data.refresh_token) {
    localStorage.setItem('spotify_refresh_token', data.refresh_token);
  }
  const expiryTime = new Date().getTime() + data.expires_in * 1000;
  localStorage.setItem('spotify_token_expiry', expiryTime.toString());
};

// Token yenileme (Refresh Token)
export const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem('spotify_refresh_token');
  const clientId = getClientId();

  if (!refreshToken || !clientId) {
    logout();
    return null;
  }

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });

    if (!response.ok) {
      throw new Error("Token yenileme başarısız oldu.");
    }

    const data = await response.json();
    saveTokens(data);
    return data.access_token;
  } catch (error) {
    console.error("Token yenileme hatası:", error);
    logout();
    return null;
  }
};

// Geçerli Access Token al (gerekirse yeniler)
export const getAccessToken = async () => {
  const token = localStorage.getItem('spotify_access_token');
  const expiry = localStorage.getItem('spotify_token_expiry');

  if (!token || !expiry) return null;

  // Jeton süresinin bitmesine 1 dakikadan az kaldıysa yenile
  if (new Date().getTime() > parseInt(expiry) - 60000) {
    return await refreshAccessToken();
  }

  return token;
};

// Çıkış yap
export const logout = () => {
  localStorage.removeItem('spotify_access_token');
  localStorage.removeItem('spotify_refresh_token');
  localStorage.removeItem('spotify_token_expiry');
  localStorage.removeItem('spotify_code_verifier');
  // Client ID'yi silmiyoruz ki kullanıcı her seferinde girmek zorunda kalmasın.
};

// Spotify API İstekleri için Ortak Fonksiyon
const spotifyFetch = async (endpoint) => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Giriş yapılmış bir oturum bulunamadı.");
  }

  const response = await fetch(`https://api.spotify.com/${endpoint}`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (response.status === 401) {
    // Oturum geçersizse yenilemeyi dene
    const newToken = await refreshAccessToken();
    if (newToken) {
      return spotifyFetch(endpoint);
    }
    throw new Error("Oturum süresi doldu. Lütfen tekrar giriş yapın.");
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || "Spotify API hatası oluştu.");
  }

  return response.json();
};

// Kullanıcı profilini çek
export const getMyProfile = () => spotifyFetch('v1/me');

// Kullanıcının kendi çalma listelerini çek
export const getMyPlaylists = async () => {
  const data = await spotifyFetch('v1/me/playlists?limit=50');
  return data.items;
};

// Herhangi bir kullanıcının herkese açık profilini ve çalma listelerini çek (Arama özelliği için)
export const getUserPlaylists = async (profileUrlOrId) => {
  let userId = profileUrlOrId.trim();
  // Eğer url girildiyse user id'yi ayıkla
  // Örn: https://open.spotify.com/user/12345?si=abc... -> 12345
  if (userId.includes('open.spotify.com/user/')) {
    const parts = userId.split('open.spotify.com/user/');
    if (parts.length > 1) {
      userId = parts[1].split('?')[0].split('/')[0];
    }
  }

  const profile = await spotifyFetch(`v1/users/${userId}`);
  const playlistsData = await spotifyFetch(`v1/users/${userId}/playlists?limit=50`);
  
  return {
    profile: {
      display_name: profile.display_name,
      images: profile.images,
      id: profile.id,
      followers: profile.followers
    },
    playlists: playlistsData.items
  };
};

// Çalma listesindeki şarkıları çek
export const getPlaylistTracks = async (playlistId) => {
  const data = await spotifyFetch(`v1/playlists/${playlistId}/tracks?limit=100`);
  return data.items.map(item => item.track).filter(track => track !== null);
};

// Son 1 Ay (short_term) En Çok Dinlenen Şarkıları Çek
export const getTopTracksShortTerm = async () => {
  const data = await spotifyFetch('v1/me/top/tracks?time_range=short_term&limit=50');
  return data.items;
};

// Son 1 Ay (short_term) En Çok Dinlenen Sanatçıları Çek
export const getTopArtistsShortTerm = async () => {
  const data = await spotifyFetch('v1/me/top/artists?time_range=short_term&limit=50');
  return data.items;
};

// Son Çalınanları Çek ve 24 Saat / 7 Gün Olarak Gruplayıp Hesapla
export const getRecentlyPlayedStats = async () => {
  const data = await spotifyFetch('v1/me/player/recently-played?limit=50');
  const tracks = data.items; // play_history nesneleri listesi

  const now = new Date().getTime();
  const MS_IN_DAY = 24 * 60 * 60 * 1000;
  const MS_IN_WEEK = 7 * MS_IN_DAY;

  // Zaman aralıklarına göre filtreleme
  const tracks24h = tracks.filter(t => (now - new Date(t.played_at).getTime()) <= MS_IN_DAY);
  const tracks7d = tracks.filter(t => (now - new Date(t.played_at).getTime()) <= MS_IN_WEEK);

  // İstatistikleri hesapla
  return {
    day: await aggregateTracksAndArtists(tracks24h),
    week: await aggregateTracksAndArtists(tracks7d)
  };
};

// Son dinlenenler listesinden en çok dinlenen şarkı ve sanatçıları hesaplayan fonksiyon
const aggregateTracksAndArtists = async (playHistoryItems) => {
  const trackCounts = {};
  const artistCounts = {};

  playHistoryItems.forEach(item => {
    const track = item.track;
    if (!track) return;
    
    // Şarkı sayımı
    if (!trackCounts[track.id]) {
      trackCounts[track.id] = {
        track: track,
        count: 0
      };
    }
    trackCounts[track.id].count += 1;

    // Sanatçı sayımı (Her şarkıda birden fazla sanatçı olabilir)
    track.artists.forEach(artist => {
      if (!artistCounts[artist.id]) {
        artistCounts[artist.id] = {
          id: artist.id,
          name: artist.name,
          external_urls: artist.external_urls,
          count: 0,
          images: [],
          genres: []
        };
      }
      artistCounts[artist.id].count += 1;
    });
  });

  // Sanatçıların detaylarını (görsellerini ve türlerini) toplu olarak çek
  const artistIds = Object.keys(artistCounts);
  if (artistIds.length > 0) {
    try {
      // 50'şerli parçalar halinde al
      const chunkSize = 50;
      for (let i = 0; i < artistIds.length; i += chunkSize) {
        const chunk = artistIds.slice(i, i + chunkSize);
        const idsParam = chunk.join(',');
        const artistsInfo = await spotifyFetch(`v1/artists?ids=${idsParam}`);
        
        artistsInfo.artists.forEach(fullArtist => {
          if (fullArtist && artistCounts[fullArtist.id]) {
            artistCounts[fullArtist.id].images = fullArtist.images || [];
            artistCounts[fullArtist.id].genres = fullArtist.genres || [];
            artistCounts[fullArtist.id].popularity = fullArtist.popularity;
          }
        });
      }
    } catch (err) {
      console.error("Sanatçı detayları alınamadı:", err);
    }
  }

  // Şarkıları dinlenme sayısına göre sırala
  const sortedTracks = Object.values(trackCounts)
    .sort((a, b) => b.count - a.count)
    .map((item, index) => ({
      ...item.track,
      play_count: item.count,
      rank: index + 1
    }));

  // Sanatçıları dinlenme sayısına göre sırala (en yüksekten en düşüğe o kişinin şarkıları kaç kez çalındı)
  const sortedArtists = Object.values(artistCounts)
    .sort((a, b) => b.count - a.count)
    .map((artist, index) => ({
      ...artist,
      play_count: artist.count,
      rank: index + 1
    }));

  return {
    tracks: sortedTracks,
    artists: sortedArtists
  };
};
