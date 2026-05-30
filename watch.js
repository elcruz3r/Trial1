const API_KEY = 'AIzaSyAbFGrYvRl4HCix1X8cxy0tIklKBPhRyp4';

const urlParams = new URLSearchParams(window.location.search);
const videoId = urlParams.get('v');

if (!videoId) {
    window.location.href = 'index.html'; 
}

// Elemen UI Player
const playerError = document.getElementById('playerError');
const customControls = document.getElementById('customControls');
const ytplCont = document.getElementById('ytplayer');
const videoContainer = document.getElementById('videoContainer');

// ==========================================
// 1. SETUP YOUTUBE IFRAME PLAYER
// ==========================================
let player;

function onYouTubeIframeAPIReady() {
    player = new YT.Player('ytplayer', {
        videoId: videoId,
        playerVars: {
            'controls': 0, 'disablekb': 1, 'rel': 0, 'modestbranding': 1, 'showinfo': 0, 'playsinline': 1
        },
        events: {
            'onReady': onPlayerReady,
            'onStateChange': onPlayerStateChange,
            'onError': onPlayerError 
        }
    });
}

function onPlayerError() {
    ytplCont.style.display = 'none';
    playerError.style.display = 'flex';
    customControls.style.display = 'none';
}

const playPauseBtn = document.getElementById('playPauseBtn');
const muteBtn = document.getElementById('muteBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const progressArea = document.getElementById('progressArea');
const progressBar = document.getElementById('progressBar');
const currentTimeDisplay = document.getElementById('currentTime');
const totalTimeDisplay = document.getElementById('totalTime');

const playIcon = playPauseBtn.querySelector('span');
const muteIcon = muteBtn ? muteBtn.querySelector('span') : null;
let timeUpdater;

function onPlayerReady() {
    playerError.style.display = 'none';
    ytplCont.style.display = 'block';
    customControls.style.display = 'flex';

    totalTimeDisplay.innerText = formatSeconds(player.getDuration());
    
    // Play/Pause
    playPauseBtn.addEventListener('click', () => {
        if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
        else player.playVideo();
    });

    // Mute (hanya di desktop krn HP biasanya pakai tombol volume fisik)
    if(muteBtn) {
        muteBtn.addEventListener('click', () => {
            if (player.isMuted()) { player.unMute(); muteIcon.innerText = 'volume_up'; } 
            else { player.mute(); muteIcon.innerText = 'volume_off'; }
        });
    }

    // Fullscreen Feature
    fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            if (videoContainer.requestFullscreen) videoContainer.requestFullscreen();
            else if (videoContainer.webkitRequestFullscreen) videoContainer.webkitRequestFullscreen(); // Safari
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
        }
    });

    // Seek Video saat Progress Bar diklik
    progressArea.addEventListener('click', (e) => {
        const rect = progressArea.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        const newTime = pos * player.getDuration();
        player.seekTo(newTime);
    });
}

function onPlayerStateChange(event) {
    if (event.data === YT.PlayerState.PLAYING) {
        playIcon.innerText = 'pause';
        timeUpdater = setInterval(updateProgressBar, 500);
    } else {
        playIcon.innerText = 'play_arrow';
        clearInterval(timeUpdater);
    }
}

function updateProgressBar() {
    const percentage = (player.getCurrentTime() / player.getDuration()) * 100;
    progressBar.style.width = percentage + '%';
    currentTimeDisplay.innerText = formatSeconds(player.getCurrentTime());
}

function formatSeconds(time) {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

// ==========================================
// 2. FETCH DATA & REKOMENDASI SIDEBAR
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    fetchVideoDetails();
    fetchRelatedVideos();

    // Toggle Deskripsi
    const descTextWrapper = document.querySelector('.desc-text-wrapper');
    const showMoreBtn = document.getElementById('showMoreBtn');

    showMoreBtn.addEventListener('click', () => {
        descTextWrapper.classList.toggle('expanded');
        showMoreBtn.innerText = descTextWrapper.classList.contains('expanded') ? 'Tampilkan lebih sedikit' : 'Tampilkan lebih banyak';
    });
});

async function fetchVideoDetails() {
    try {
        const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoId}&key=${API_KEY}`;
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.items && data.items.length > 0) {
            const snippet = data.items[0].snippet;
            const stats = data.items[0].statistics;
            
            document.title = `${snippet.title} - UTBK Tube`;
            document.getElementById('watchTitle').innerText = snippet.title;
            document.getElementById('watchChannel').innerText = snippet.channelTitle;
            document.getElementById('watchDesc').innerText = snippet.description;
            
            const views = parseInt(stats.viewCount).toLocaleString('id-ID');
            const date = new Date(snippet.publishedAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
            document.getElementById('watchStats').innerText = `${views} x ditonton • ${date}`;
            
            let likeCount = stats.likeCount;
            if (likeCount > 1000) likeCount = (likeCount / 1000).toFixed(1) + ' rb';
            document.getElementById('likeCount').innerText = likeCount;
        }
    } catch (e) { console.error("Gagal load detail", e); }
}

async function fetchRelatedVideos() {
    try {
        // Ambil ID dulu via Search
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=id&maxResults=10&q=UTBK SNBT Edukasi&type=video&key=${API_KEY}`;
        const searchRes = await fetch(searchUrl);
        const searchData = await searchRes.json();
        
        if (!searchData.items) return;

        const videoIds = searchData.items.map(item => item.id.videoId).join(',');
        
        // Ambil detail lengkap untuk Durasi
        const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${API_KEY}`;
        const videosRes = await fetch(videosUrl);
        const videosData = await videosRes.json();

        const relatedContainer = document.getElementById('relatedVideosContainer');
        
        videosData.items.forEach(video => {
            if (video.id === videoId) return; 
            
            const snippet = video.snippet;
            const details = video.contentDetails;
            const stats = video.statistics;
            const date = new Date(snippet.publishedAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });
            
            // Format fungsi ada di lokal sini (supaya tidak dependency ke script.js)
            let views = stats.viewCount;
            if (views >= 1000000) views = (views / 1000000).toFixed(1).replace('.', ',') + ' jt';
            else if (views >= 1000) views = (views / 1000).toFixed(1).replace('.', ',') + ' rb';

            const match = details.duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
            let h = (match[1] || '').replace('H', ''); let m = (match[2] || '').replace('M', ''); let s = (match[3] || '').replace('S', '');
            let durationStr = (h ? h+':' : '') + (m ? m.padStart(2, '0') : '00') + ':' + (s ? s.padStart(2, '0') : '00');
            durationStr = durationStr.startsWith('00:') ? durationStr.slice(3) : durationStr;

            const card = `
                <article class="related-card" onclick="window.location.href='watch.html?v=${video.id}'">
                    <div class="thumbnail" style="position: relative;">
                        <img src="${snippet.thumbnails.medium.url}" alt="${snippet.title}" style="width: 100%; border-radius: 8px;">
                        <span style="position: absolute; bottom: 4px; right: 4px; background: rgba(0,0,0,0.8); color: white; padding: 2px 4px; border-radius: 4px; font-size: 0.7rem;">${durationStr}</span>
                    </div>
                    <div class="video-details">
                        <h3 class="video-title" title="${snippet.title}">${snippet.title}</h3>
                        <p class="channel-name">${snippet.channelTitle}</p>
                        <p class="video-stats">${views} x ditonton • ${date}</p>
                    </div>
                </article>
            `;
            relatedContainer.insertAdjacentHTML('beforeend', card);
        });
    } catch (e) { console.error("Gagal load related", e); }
}