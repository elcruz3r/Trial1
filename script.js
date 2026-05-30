// Gunakan API Key kamu
const API_KEY = 'AIzaSyAbFGrYvRl4HCix1X8cxy0tIklKBPhRyp4'; 
let currentHomeVideos = []; 

// STATE UNTUK INFINITE SCROLL
let nextPageToken = '';
let isFetching = false;
let currentActiveQuery = '';
let currentActiveGrid = 'homeGrid';

// ==========================================
// 1. SISTEM ROUTER
// ==========================================
function goHome() {
    document.getElementById('home-view').style.display = 'block';
    document.getElementById('search-view').style.display = 'none';
    document.getElementById('watch-view').style.display = 'none';
    document.getElementById('searchInput').value = ''; 
    document.getElementById('yt-player').src = '';
}

function showSearch(queryText) {
    document.getElementById('home-view').style.display = 'none';
    document.getElementById('search-view').style.display = 'block';
    document.getElementById('watch-view').style.display = 'none';
    document.getElementById('search-title-text').innerText = `Hasil pencarian untuk: "${queryText}"`;
    document.getElementById('yt-player').src = '';
}

function playVideo(videoId, title, channel) {
    document.getElementById('home-view').style.display = 'none';
    document.getElementById('search-view').style.display = 'none';
    document.getElementById('watch-view').style.display = 'block';

    const iframe = document.getElementById('yt-player');
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;

    document.getElementById('watch-title').innerText = title;
    document.getElementById('watch-channel-name').innerText = channel;
    document.getElementById('watch-avatar').innerText = channel.substring(0, 2).toUpperCase();

    renderRelatedVideos();
    scrollToTop();
}

// ==========================================
// 2. FUNGSI API YOUTUBE UTAMA & SHORTS
// ==========================================

async function fetchYouTubeAPI(searchQuery, targetElementId, isLoadMore = false) {
    if (isFetching) return; 
    isFetching = true;

    currentActiveQuery = searchQuery;
    currentActiveGrid = targetElementId;

    const forcedQuery = `${searchQuery} SNBT UTBK SMA Kuliah Pembahasan`;
    let url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(forcedQuery)}&type=video&maxResults=12&key=${API_KEY}`;
    
    if (isLoadMore && nextPageToken) url += `&pageToken=${nextPageToken}`;

    const targetDiv = document.getElementById(targetElementId);

    if (!isLoadMore) {
        targetDiv.innerHTML = '<div class="loading-indicator">Memuat video pendidikan terbaik...</div>';
    } else {
        const oldLoader = document.getElementById('scroll-loader');
        if(oldLoader) oldLoader.remove();
        targetDiv.insertAdjacentHTML('beforeend', '<div id="scroll-loader" class="loading-indicator">Memuat lebih banyak video...</div>');
    }

    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.error) throw new Error(data.error.message);

        nextPageToken = data.nextPageToken || ''; 

        const formattedVideos = data.items.map(item => {
            const doc = new DOMParser().parseFromString(item.snippet.title, "text/html");
            return {
                ytId: item.id.videoId,
                title: doc.documentElement.textContent,
                channel: item.snippet.channelTitle,
                views: Math.floor(Math.random() * 90 + 10) + " rb" 
            };
        });

        if(targetElementId === 'homeGrid') {
            if (isLoadMore) currentHomeVideos = [...currentHomeVideos, ...formattedVideos];
            else currentHomeVideos = formattedVideos;
        }

        if (isLoadMore) {
            const loader = document.getElementById('scroll-loader');
            if (loader) loader.remove();
            renderVideoGrid(formattedVideos, targetElementId, true);
        } else {
            renderVideoGrid(formattedVideos, targetElementId, false);
        }

    } catch (error) {
        targetDiv.innerHTML = `<div class="loading-indicator" style="color:red;">Error: Gagal memuat video. Pastikan jaringan aman.</div>`;
    } finally {
        isFetching = false; 
    }
}

async function fetchShortsAPI(topicQuery) {
    const forcedQuery = `#shorts ${topicQuery} SNBT UTBK`;
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(forcedQuery)}&type=video&maxResults=8&key=${API_KEY}`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (data.error) return;

        const formattedShorts = data.items.map(item => {
            const doc = new DOMParser().parseFromString(item.snippet.title, "text/html");
            return {
                ytId: item.id.videoId,
                title: doc.documentElement.textContent,
                views: Math.floor(Math.random() * 800 + 50) + " rb" 
            };
        });

        renderShortsGrid(formattedShorts);

    } catch (error) {
        console.error("Gagal menarik data Shorts", error);
    }
}

// ==========================================
// 3. FUNGSI RENDER HTML
// ==========================================

function renderVideoGrid(videosArray, targetElementId, appendMode = false) {
    const grid = document.getElementById(targetElementId);
    let htmlString = ''; 

    videosArray.forEach(video => {
        const initial = video.channel.substring(0, 2).toUpperCase();
        const thumbnailUrl = `https://img.youtube.com/vi/${video.ytId}/mqdefault.jpg`;
        const safeTitle = video.title.replace(/'/g, "\\'").replace(/"/g, "&quot;");
        const safeChannel = video.channel.replace(/'/g, "\\'").replace(/"/g, "&quot;");

        htmlString += `
            <div class="video-card" onclick="playVideo('${video.ytId}', '${safeTitle}', '${safeChannel}')">
                <div class="thumbnail">
                    <img src="${thumbnailUrl}" alt="Thumbnail">
                </div>
                <div class="video-info">
                    <div class="channel-avatar">${initial}</div>
                    <div class="video-text">
                        <h3>${video.title}</h3>
                        <p>${video.channel}</p>
                        <p>${video.views} ditonton</p>
                    </div>
                </div>
            </div>
        `;
    });

    if (appendMode) grid.insertAdjacentHTML('beforeend', htmlString);
    else grid.innerHTML = htmlString;
}

function renderShortsGrid(shortsArray) {
    const shortsGrid = document.getElementById('shortsGrid');
    shortsGrid.innerHTML = ''; 

    shortsArray.forEach(short => {
        const thumbnailUrl = `https://img.youtube.com/vi/${short.ytId}/hqdefault.jpg`;
        const safeTitle = short.title.replace(/'/g, "\\'").replace(/"/g, "&quot;");

        const cardHTML = `
            <div class="shorts-card" onclick="playVideo('${short.ytId}', '${safeTitle}', 'Shorts')">
                <img src="${thumbnailUrl}" alt="Shorts">
                <div class="shorts-info">
                    <div class="shorts-title">${short.title}</div>
                    <div class="shorts-views">${short.views} ditonton</div>
                </div>
            </div>
        `;
        shortsGrid.innerHTML += cardHTML;
    });
}

function renderRelatedVideos() {
    const relatedContainer = document.getElementById('relatedGrid');
    relatedContainer.innerHTML = '';

    const shuffled = [...currentHomeVideos].sort(() => 0.5 - Math.random()).slice(0, 6);

    shuffled.forEach(video => {
        const initial = video.channel.substring(0, 2).toUpperCase();
        const thumbnailUrl = `https://img.youtube.com/vi/${video.ytId}/mqdefault.jpg`;
        const safeTitle = video.title.replace(/'/g, "\\'").replace(/"/g, "&quot;");
        const safeChannel = video.channel.replace(/'/g, "\\'").replace(/"/g, "&quot;");

        const cardHTML = `
            <div class="related-card" onclick="playVideo('${video.ytId}', '${safeTitle}', '${safeChannel}')" style="margin-bottom: 12px;">
                <div class="related-thumbnail">
                    <img src="${thumbnailUrl}" alt="Thumbnail">
                </div>
                <div class="related-info">
                    <h4>${video.title}</h4>
                    <div class="related-channel-row">
                        <div class="channel-avatar">${initial}</div>
                        <p>${video.channel}</p>
                    </div>
                    <p style="margin-top: 2px;">${video.views} ditonton</p>
                </div>
            </div>
        `;
        relatedContainer.innerHTML += cardHTML;
    });
}

// ==========================================
// 4. EVENT LISTENERS & SCROLL LOGIC
// ==========================================

const contentArea = document.getElementById('mainContent');

// 1. Logika Infinite Scroll & Munculnya Tombol FAB
contentArea.addEventListener('scroll', function() {
    const isHomeVisible = document.getElementById('home-view').style.display !== 'none';
    const isSearchVisible = document.getElementById('search-view').style.display !== 'none';
    const fab = document.getElementById('fabTop');

    if (this.scrollTop > 400) {
        fab.style.display = 'flex';
    } else {
        fab.style.display = 'none';
    }

    if (isHomeVisible || isSearchVisible) {
        if (this.scrollHeight - this.scrollTop - this.clientHeight < 200) {
            if (!isFetching && nextPageToken) {
                fetchYouTubeAPI(currentActiveQuery, currentActiveGrid, true);
            }
        }
    }
});

// 2. Fungsi Tombol FAB (Gulir ke Atas)
function scrollToTop() {
    contentArea.scrollTo({ top: 0, behavior: 'smooth' });
}

// Filter Kategori (Mencari Video Biasa + Memperbarui Shorts)
function filterHome(category) {
    goHome(); 
    scrollToTop();
    nextPageToken = ''; 

    document.querySelectorAll('.chip, .sidebar-item').forEach(el => el.classList.remove('active'));
    event.currentTarget.classList.add('active'); 

    let query = "Pembahasan SNBT UTBK 2026";
    if (category !== 'Semua') query = category;
    
    fetchYouTubeAPI(query, 'homeGrid');
    fetchShortsAPI(query);
}

// Pencarian
function handleSearch(event) {
    if (event.key === 'Enter') triggerSearch();
}

function triggerSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if(query !== "") {
        nextPageToken = ''; 
        scrollToTop();
        showSearch(query);
        fetchYouTubeAPI(query, 'searchGrid');
    }
}

// Dropdown Mapel
document.getElementById('mapelBtn').addEventListener('click', function(e) {
    e.preventDefault();
    this.classList.toggle('active');
    document.getElementById('mapelDropdown').classList.toggle('show');
});

// Load Data Pertama Kali Saat Web Dibuka
window.onload = () => {
    fetchYouTubeAPI("Persiapan UTBK SNBT 2026", 'homeGrid');
    fetchShortsAPI("Tips Belajar");
};