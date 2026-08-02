// --- 1. FULL SCREEN LOGIC ---
document.getElementById('fullscreen-btn').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(err => console.error(err));
    else document.exitFullscreen();
});

const adContainer = document.getElementById('dynamic-ad');
document.getElementById('ad-fullscreen-btn').addEventListener('click', () => {
    if (!document.fullscreenElement) adContainer.requestFullscreen().catch(err => console.error(err));
    else document.exitFullscreen();
});

// --- 2. EXACT ADVERTISEMENT CONFIGURATION ---
// ⚠️ Update these numbers to match EXACTLY how many files you have saved in your 'ads' folder.
// If you say you have 10, but only have 4, the screen will go black.
const AD_COUNTS = {
    man:     { photos: 4, videos: 2 }, // Looks for man1.jpg to man4.jpg, and man1.mp4 to man2.mp4
    woman:   { photos: 4, videos: 2 },
    child:   { photos: 4, videos: 2 },
    generic: { photos: 4, videos: 2 }
};

function generateAdList(prefix, counts) {
    let list = [];
    for (let i = 1; i <= counts.photos; i++) list.push(`ads/${prefix}${i}.jpg`);
    for (let i = 1; i <= counts.videos; i++) list.push(`ads/${prefix}${i}.mp4`);
    return list;
}

const manAds = generateAdList('man', AD_COUNTS.man);
const womanAds = generateAdList('woman', AD_COUNTS.woman);
const childAds = generateAdList('child', AD_COUNTS.child);
const genericAds = generateAdList('generic', AD_COUNTS.generic);

// Trackers
let manIndex = 0;
let womanIndex = 0;
let childIndex = 0;
let genericIndex = 0;
let currentMajority = 'none';

// Dual Layer Elements
const adImg1 = document.getElementById('ad-img-1');
const adImg2 = document.getElementById('ad-img-2');
const adVid1 = document.getElementById('ad-vid-1');
const adVid2 = document.getElementById('ad-vid-2');
const adOverlay = document.getElementById('ad-overlay');
let activeLayer = 1; 

// --- 3. ZERO-GLITCH CONTINUOUS 3-SECOND LOOP ENGINE ---
function displayNextAd() {
    let selectedAd = "";
    let themeClass = "";

    // Safely check demographic and strictly loop the arrays back to 0
    if (currentMajority === 'male') {
        if (manAds.length === 0) return; // Failsafe if empty
        selectedAd = manAds[manIndex++];
        if (manIndex >= manAds.length) manIndex = 0;
        themeClass = 'ad-male';
    } else if (currentMajority === 'female') {
        if (womanAds.length === 0) return;
        selectedAd = womanAds[womanIndex++];
        if (womanIndex >= womanAds.length) womanIndex = 0;
        themeClass = 'ad-female';
    } else if (currentMajority === 'child') {
        if (childAds.length === 0) return;
        selectedAd = childAds[childIndex++];
        if (childIndex >= childAds.length) childIndex = 0;
        themeClass = 'ad-child';
    } else {
        if (genericAds.length === 0) return;
        selectedAd = genericAds[genericIndex++];
        if (genericIndex >= genericAds.length) genericIndex = 0;
        themeClass = 'ad-neutral';
    }

    adOverlay.style.opacity = '0';
    adContainer.className = `ad-container ${themeClass}`;

    const isVideo = selectedAd.endsWith('.mp4') || selectedAd.endsWith('.webm');

    // SMOOTH CROSS-FADE LOGIC (New ad fades in over old ad)
    if (activeLayer === 1) {
        if (isVideo) {
            adVid2.src = selectedAd;
            let playPromise = adVid2.play();
            if (playPromise !== undefined) playPromise.catch(() => {}); // Ignore play errors cleanly
            adVid2.style.opacity = '1';
            adImg2.style.opacity = '0';
        } else {
            adVid2.pause();
            adImg2.src = selectedAd;
            adImg2.style.opacity = '1';
            adVid2.style.opacity = '0';
        }
        
        // Wait for the new layer to fade in before hiding the old one
        setTimeout(() => {
            adVid1.style.opacity = '0';
            adImg1.style.opacity = '0';
            adVid1.pause();
        }, 1000); 
        
        activeLayer = 2;

    } else {
        if (isVideo) {
            adVid1.src = selectedAd;
            let playPromise = adVid1.play();
            if (playPromise !== undefined) playPromise.catch(() => {});
            adVid1.style.opacity = '1';
            adImg1.style.opacity = '0';
        } else {
            adVid1.pause();
            adImg1.src = selectedAd;
            adImg1.style.opacity = '1';
            adVid1.style.opacity = '0';
        }

        setTimeout(() => {
            adVid2.style.opacity = '0';
            adImg2.style.opacity = '0';
            adVid2.pause();
        }, 1000); 
        
        activeLayer = 1;
    }
}

// THIS KEEPS THE ADS CONTINUOUSLY REPEATING EVERY 3 SECONDS
setInterval(displayNextAd, 3000);


// --- 4. FIXED CHARTJS INITIALIZATION ---
const ctx = document.getElementById('genderChart').getContext('2d');
const genderChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
        labels: ['Male', 'Female', 'Child'],
        datasets: [{ data: [0, 0, 0], backgroundColor: ['#3b82f6', '#ec4899', '#10b981'], borderWidth: 0 }]
    },
    options: {
        responsive: true, 
        maintainAspectRatio: false, 
        layout: { padding: { top: 10, bottom: 10 } },
        plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 15 } } }, 
        cutout: '75%'
    }
});


// --- 5. BROWSER AI ENGINE (Face-API) ---
const video = document.getElementById('webcam');
const statusIndicator = document.getElementById('status-indicator');
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL)
]).then(startVideo);

function startVideo() {
    statusIndicator.innerHTML = '<div class="dot" style="background-color: #10b981;"></div> AI ACTIVE';
    statusIndicator.style.color = '#10b981';
    statusIndicator.style.background = 'rgba(16, 185, 129, 0.1)';
    statusIndicator.style.borderColor = 'rgba(16, 185, 129, 0.3)';

    navigator.mediaDevices.getUserMedia({ video: {} })
        .then(stream => { video.srcObject = stream; })
        .catch(err => console.error("Camera error:", err));
        
    // Fire the very first ad manually
    displayNextAd();
}

video.addEventListener('play', () => {
    const canvas = faceapi.createCanvasFromMedia(video);
    document.getElementById('video-container').append(canvas);
    
    const displaySize = { width: video.clientWidth, height: video.clientHeight };
    faceapi.matchDimensions(canvas, displaySize);

    setInterval(async () => {
        const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions()).withAgeAndGender();
        const resizedDetections = faceapi.resizeResults(detections, displaySize);
        
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);

        let maleCount = 0; let femaleCount = 0; let childCount = 0;

        resizedDetections.forEach(detection => {
            const box = detection.detection.box;
            const gender = detection.gender; 
            const age = detection.age;

            let displayLabel = gender.toUpperCase();
            let boxColor = gender === 'male' ? '#3b82f6' : '#ec4899';

            if (age < 16) {
                childCount++;
                displayLabel = 'CHILD';
                boxColor = '#10b981'; 
            } else {
                if (gender === 'male') maleCount++;
                else femaleCount++;
            }
            
            const drawBox = new faceapi.draw.DrawBox(box, {
                label: displayLabel,
                boxColor: boxColor
            });
            drawBox.draw(canvas);
        });

        updateDashboardStats(maleCount, femaleCount, childCount);
    }, 1000);
});

// --- 6. PASSIVE DEMOGRAPHIC TRACKING ---
function updateDashboardStats(maleCount, femaleCount, childCount) {
    const totalCount = maleCount + femaleCount + childCount;

    updateElementText(document.getElementById('total-count'), totalCount);
    updateElementText(document.getElementById('male-count'), maleCount);
    updateElementText(document.getElementById('female-count'), femaleCount);
    updateElementText(document.getElementById('child-count'), childCount);

    if (totalCount > 0) {
        genderChart.data.datasets[0].data = [maleCount, femaleCount, childCount];
        genderChart.update();
    }

    const elMajority = document.getElementById('majority-gender');
    let maxCount = Math.max(maleCount, femaleCount, childCount);

    // Only updates the variable so the 3-second loop handles it calmly
    if (maxCount === 0) {
        currentMajority = 'none'; 
        elMajority.innerText = 'No Audience'; elMajority.style.color = '#94a3b8';
    } else if (childCount === maxCount) {
        currentMajority = 'child';
        elMajority.innerText = 'Child Audience'; elMajority.style.color = '#10b981';
    } else if (femaleCount === maxCount) {
        currentMajority = 'female';
        elMajority.innerText = 'Female Audience'; elMajority.style.color = '#ec4899';
    } else {
        currentMajority = 'male';
        elMajority.innerText = 'Male Audience'; elMajority.style.color = '#3b82f6';
    }
}

function updateElementText(element, value) {
    if (element.innerText != value) {
        element.innerText = value;
        element.classList.remove('update-flash');
        void element.offsetWidth;
        element.classList.add('update-flash');
    }
}
