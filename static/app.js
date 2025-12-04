const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const limitInput = document.getElementById('limit-input');
const resultsGrid = document.getElementById('results-grid');
const actionsBar = document.getElementById('actions-bar');
const selectionCountSpan = document.getElementById('selection-count');
const selectAllBtn = document.getElementById('select-all-btn');
const deselectAllBtn = document.getElementById('deselect-all-btn');
const downloadSelectedBtn = document.getElementById('download-selected-btn');
const downloadAllBtn = document.getElementById('download-all-btn');

// Modal elements
const modal = document.getElementById('image-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalImage = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalUser = document.getElementById('modal-user');
const modalSize = document.getElementById('modal-size');
const modalDimensions = document.getElementById('modal-dimensions');
const modalSelectBtn = document.getElementById('modal-select-btn');
const modalDownloadLink = document.getElementById('modal-download-link');

let currentImages = [];
let selectedImageIds = new Set();
let currentModalImageId = null;

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
});

selectAllBtn.addEventListener('click', () => {
    currentImages.forEach(img => selectedImageIds.add(img.pageid));
    renderImages();
    updateSelectionUI();
});

deselectAllBtn.addEventListener('click', () => {
    selectedImageIds.clear();
    renderImages();
    updateSelectionUI();
});

downloadSelectedBtn.addEventListener('click', () => downloadImages(true));
downloadAllBtn.addEventListener('click', () => downloadImages(false));

// Modal Event Listeners
modalCloseBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display === 'flex') closeModal();
});

modalSelectBtn.addEventListener('click', () => {
    if (currentModalImageId) {
        toggleSelection(currentModalImageId);
    }
});

async function performSearch() {
    const query = searchInput.value.trim();
    const limit = limitInput.value;

    if (!query) return;

    searchBtn.disabled = true;
    searchBtn.textContent = 'Searching...';
    resultsGrid.innerHTML = '<div class="empty-state">Loading...</div>';

    try {
        const response = await fetch(`/api/search?query=${encodeURIComponent(query)}&limit=${limit}`);
        const data = await response.json();

        if (data.error) {
            alert(data.error);
            return;
        }

        currentImages = data;
        selectedImageIds.clear();
        renderImages();

        if (currentImages.length > 0) {
            actionsBar.style.display = 'flex';
        } else {
            actionsBar.style.display = 'none';
            resultsGrid.innerHTML = '<div class="empty-state">No results found.</div>';
        }

    } catch (error) {
        console.error('Error:', error);
        resultsGrid.innerHTML = '<div class="empty-state">An error occurred while searching.</div>';
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = 'Search';
        updateSelectionUI();
    }
}

function renderImages() {
    resultsGrid.innerHTML = '';

    currentImages.forEach(img => {
        const card = document.createElement('div');
        card.className = `image-card ${selectedImageIds.has(img.pageid) ? 'selected' : ''}`;

        // Open modal on card click
        card.onclick = () => openModal(img);

        const width = img.width || '?';
        const height = img.height || '?';
        const user = img.user || 'Unknown';

        card.innerHTML = `
            <div class="selection-overlay">
                <span class="check-icon">✓</span>
            </div>
            <img src="${img.url}" alt="${img.title}" loading="lazy">
            <div class="image-info">
                <div class="image-title" title="${img.title}">${img.title}</div>
                <div class="image-meta">
                    <span>${width}x${height}</span>
                    <span>${user}</span>
                </div>
            </div>
        `;

        // Handle selection click specifically on the overlay
        const overlay = card.querySelector('.selection-overlay');
        overlay.onclick = (e) => {
            e.stopPropagation(); // Prevent modal from opening
            toggleSelection(img.pageid);
        };

        resultsGrid.appendChild(card);
    });
}

function toggleSelection(pageid) {
    if (selectedImageIds.has(pageid)) {
        selectedImageIds.delete(pageid);
    } else {
        selectedImageIds.add(pageid);
    }

    // Update Grid UI
    renderImages(); // Re-render to update styles
    updateSelectionUI();

    // Update Modal UI if open
    if (currentModalImageId === pageid) {
        updateModalSelectBtn(pageid);
    }
}

function updateSelectionUI() {
    selectionCountSpan.textContent = selectedImageIds.size;
    downloadSelectedBtn.disabled = selectedImageIds.size === 0;

    if (selectedImageIds.size === 0) {
        downloadSelectedBtn.style.opacity = '0.5';
        downloadSelectedBtn.style.cursor = 'not-allowed';
    } else {
        downloadSelectedBtn.style.opacity = '1';
        downloadSelectedBtn.style.cursor = 'pointer';
    }
}

function openModal(img) {
    currentModalImageId = img.pageid;

    modalImage.src = img.url;
    modalImage.alt = img.title;
    modalTitle.textContent = img.title;
    modalUser.textContent = img.user || 'Unknown';
    modalSize.textContent = formatBytes(img.size);
    modalDimensions.textContent = `${img.width} x ${img.height}`;
    modalDownloadLink.href = img.url;

    updateModalSelectBtn(img.pageid);

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

function closeModal() {
    modal.style.display = 'none';
    currentModalImageId = null;
    modalImage.src = ''; // Clear image
    document.body.style.overflow = ''; // Restore scrolling
}

function updateModalSelectBtn(pageid) {
    if (selectedImageIds.has(pageid)) {
        modalSelectBtn.textContent = 'Deselect Image';
        modalSelectBtn.classList.remove('primary-btn');
        modalSelectBtn.classList.add('secondary-btn');
    } else {
        modalSelectBtn.textContent = 'Select Image';
        modalSelectBtn.classList.remove('secondary-btn');
        modalSelectBtn.classList.add('primary-btn');
    }
}

function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

async function downloadImages(onlySelected) {
    const imagesToDownload = onlySelected
        ? currentImages.filter(img => selectedImageIds.has(img.pageid))
        : currentImages;

    if (imagesToDownload.length === 0) return;

    const btn = onlySelected ? downloadSelectedBtn : downloadAllBtn;
    const originalText = btn.textContent;
    btn.textContent = 'Starting...';
    btn.disabled = true;

    try {
        const response = await fetch('/api/download', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ images: imagesToDownload })
        });

        const result = await response.json();

        if (result.error) {
            alert('Download failed: ' + result.error);
        } else {
            alert(result.message);
        }

    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while starting the download.');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}
