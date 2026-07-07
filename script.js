const navToggle = document.querySelector('.nav-toggle');
const navBar = document.querySelector('.nav-bar');
const contactForm = document.getElementById('contactForm');
const formFeedback = document.getElementById('formFeedback');
const contactStatus = document.getElementById('contactStatus');
const dashboardLoginBtn = document.getElementById('dashboardLoginBtn');
const dashboardPassword = document.getElementById('dashboardPassword');
const dashboardMessage = document.getElementById('dashboardMessage');
const dashboardPanel = document.getElementById('dashboardPanel');
const dashboardLogout = document.getElementById('dashboardLogout');
const dashboardServices = document.getElementById('dashboardServices');
const dashboardTours = document.getElementById('dashboardTours');
const dashboardGallery = document.getElementById('dashboardGallery');
const dashboardItinerary = document.getElementById('dashboardItinerary');
const dashboardRequestCount = document.getElementById('dashboardRequestCount');
const requestList = document.getElementById('requestList');
const heroImageInput = document.getElementById('heroImageInput');
const aboutImageInput = document.getElementById('aboutImageInput');
const galleryImageInput1 = document.getElementById('galleryImageInput1');
const galleryImageInput2 = document.getElementById('galleryImageInput2');
const galleryImageInput3 = document.getElementById('galleryImageInput3');
const itineraryImageInput = document.getElementById('itineraryImageInput');
const dashboardToggleBtn = document.getElementById('dashboardToggleBtn');
const dashboardLogin = document.getElementById('dashboardLogin');
const heroImage = document.querySelector('.hero-image-frame img');
const aboutImage = document.querySelector('.about-card-image');
const galleryImages = document.querySelectorAll('.gallery-card img');
const itineraryImage = document.querySelector('.itinerary-card-image');

const API_BASE = 'api.php';
const ADMIN_PASSWORD = 'gawa123';
const contactRequests = [];
let serverRequests = [];
let localContactRequests = [];

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Server error');
  }
  return response.json();
}

function getLocalContactRequests() {
  const saved = localStorage.getItem('localContactRequests');
  try {
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalContactRequests(requests) {
  localStorage.setItem('localContactRequests', JSON.stringify(requests));
}

function saveLocalContactRequest(request) {
  localContactRequests.push(request);
  saveLocalContactRequests(localContactRequests);
}

function removeLocalContactRequest(index) {
  if (index < 0 || index >= localContactRequests.length) return;
  localContactRequests.splice(index, 1);
  saveLocalContactRequests(localContactRequests);
}

function setContactStatus(message = '', isError = false) {
  if (!contactStatus) return;
  contactStatus.textContent = message;
  contactStatus.classList.toggle('error', isError);
  contactStatus.classList.toggle('hidden', !message);
}

function clearContactStatus() {
  setContactStatus('');
}

function hideContactStatus() {
  if (!contactStatus) return;
  contactStatus.classList.add('hidden');
}

function showContactStatus(message, isError = false) {
  setContactStatus(message, isError);
}

function setFormFeedback(message, isError = false) {
  if (!formFeedback) return;
  formFeedback.textContent = message;
  formFeedback.style.color = isError ? '#d64545' : 'var(--accent)';
}

function resetFeedback() {
  if (!formFeedback) return;
  formFeedback.textContent = '';
  formFeedback.style.color = 'var(--accent)';
}

function renderDashboard() {
  const combinedRequests = [...serverRequests, ...localContactRequests];
  contactRequests.splice(0, contactRequests.length, ...combinedRequests);

  dashboardServices.textContent = document.querySelectorAll('.service-card').length;
  dashboardTours.textContent = document.querySelectorAll('.tour-card').length;
  dashboardGallery.textContent = document.querySelectorAll('.gallery-card').length;
  dashboardItinerary.textContent = document.querySelectorAll('.itinerary-card').length;
  dashboardRequestCount.textContent = `${contactRequests.length} request${contactRequests.length === 1 ? '' : 's'}`;

  if (!requestList) return;
  requestList.innerHTML = contactRequests.length
    ? contactRequests
        .map((request, index) => {
          const type = index < serverRequests.length ? 'server' : 'local';
          return `
          <div class="request-item">
            <div>
              <strong>${request.name}</strong>
              <span>${request.email}</span>
              <p>${request.message}</p>
            </div>
            <button class="button button-secondary request-remove" data-index="${index}" data-type="${type}">Remove</button>
          </div>
        `;
        })
        .join('')
    : '<p class="empty-message">No contact requests yet.</p>';

  requestList.querySelectorAll('.request-remove').forEach((button) => {
    button.addEventListener('click', async () => {
      const index = Number(button.dataset.index);
      const type = button.dataset.type;

      if (type === 'local') {
        removeLocalContactRequest(index - serverRequests.length);
        renderDashboard();
        return;
      }

      try {
        await fetchJson(`${API_BASE}?action=deleteRequest&index=${index}`, { method: 'DELETE' });
        serverRequests.splice(index, 1);
        renderDashboard();
      } catch (error) {
        dashboardMessage.textContent = 'Unable to remove request from server. Please try again later.';
        dashboardMessage.classList.add('error');
      }
    });
  });
}

async function unlockDashboard() {
  const password = dashboardPassword.value.trim();
  if (password === ADMIN_PASSWORD) {
    dashboardPanel.classList.remove('hidden');
    dashboardMessage.textContent = 'Dashboard unlocked successfully.';
    dashboardMessage.classList.remove('error');
    dashboardPassword.value = '';
    renderDashboard();
  } else {
    dashboardMessage.textContent = 'Invalid password. Please try again.';
    dashboardMessage.classList.add('error');
  }
}

function lockDashboard() {
  dashboardPanel.classList.add('hidden');
  dashboardMessage.textContent = 'Dashboard locked. Enter password to access it again.';
  dashboardMessage.classList.remove('error');
}

async function loadImagesFromServer() {
  try {
    const images = await fetchJson(`${API_BASE}?action=getImages`);
    if (heroImage && images.hero) heroImage.src = images.hero;
    if (aboutImage && images.about) aboutImage.src = images.about;
    if (galleryImages[0] && images.gallery1) galleryImages[0].src = images.gallery1;
    if (galleryImages[1] && images.gallery2) galleryImages[1].src = images.gallery2;
    if (galleryImages[2] && images.gallery3) galleryImages[2].src = images.gallery3;
    if (itineraryImage && images.itinerary) itineraryImage.src = images.itinerary;
  } catch (error) {
    console.warn('Unable to load images from server:', error);
  }
}

async function uploadSectionImage(section, file, imageElement, fallbackText) {
  if (!file) return;
  const formData = new FormData();
  formData.append('section', section);
  formData.append('image', file);

  try {
    const result = await fetchJson(`${API_BASE}?action=uploadImage`, {
      method: 'POST',
      body: formData,
    });
    if (imageElement && result.url) {
      imageElement.src = result.url;
      imageElement.alt = fallbackText || imageElement.alt;
    }
  } catch (error) {
    console.warn('Unable to upload image:', error);
  }
}

function setImageFromFile(input, imageElement, section, fallbackText) {
  if (!input || !imageElement || !section) return;
  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (!file) return;
    uploadSectionImage(section, file, imageElement, fallbackText);
  });
}

loadImagesFromServer();

if (heroImageInput && heroImage) {
  setImageFromFile(heroImageInput, heroImage, 'hero', 'Updated hero image');
}

if (aboutImageInput && aboutImage) {
  setImageFromFile(aboutImageInput, aboutImage, 'about', 'Updated about image');
}

if (galleryImageInput1 && galleryImages[0]) {
  setImageFromFile(galleryImageInput1, galleryImages[0], 'gallery1', 'Updated gallery image 1');
}

if (galleryImageInput2 && galleryImages[1]) {
  setImageFromFile(galleryImageInput2, galleryImages[1], 'gallery2', 'Updated gallery image 2');
}

if (galleryImageInput3 && galleryImages[2]) {
  setImageFromFile(galleryImageInput3, galleryImages[2], 'gallery3', 'Updated gallery image 3');
}

if (itineraryImageInput && itineraryImage) {
  setImageFromFile(itineraryImageInput, itineraryImage, 'itinerary', 'Updated itinerary image');
}

if (dashboardToggleBtn && dashboardLogin) {
  dashboardToggleBtn.addEventListener('click', () => {
    dashboardLogin.classList.toggle('hidden');
    if (!dashboardLogin.classList.contains('hidden')) {
      dashboardMessage.textContent = '';
    }
  });
}

if (navToggle && navBar) {
  navToggle.addEventListener('click', () => {
    navBar.classList.toggle('nav-open');
    navToggle.textContent = navBar.classList.contains('nav-open') ? '✕' : '☰';
  });
}

async function loadContactRequestsFromServer() {
  try {
    const requests = await fetchJson(`${API_BASE}?action=getRequests`);
    serverRequests = Array.isArray(requests) ? requests : [];
    localContactRequests = getLocalContactRequests();
    renderDashboard();
    clearContactStatus();
  } catch (error) {
    serverRequests = [];
    localContactRequests = getLocalContactRequests();
    renderDashboard();
    console.warn('Unable to load contact requests from server:', error);
    showContactStatus('Contact service is offline. New requests will be saved locally.', true);
  }
}

async function submitContactRequest(requestData) {
  return fetchJson(`${API_BASE}?action=submitRequest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestData),
  });
}

if (contactForm) {
  const localRequests = getLocalContactRequests();
  contactRequests.splice(0, contactRequests.length, ...localRequests);
  renderDashboard();

  loadContactRequestsFromServer();
  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = contactForm.name.value.trim();
    const email = contactForm.email.value.trim();
    const message = contactForm.message.value.trim();

    if (!name || !email || !message) {
      setFormFeedback('Please complete all fields before sending your request.', true);
      return;
    }

    const requestData = { name, email, message, submittedAt: new Date().toISOString() };

    try {
      const savedRequest = await submitContactRequest(requestData);
      serverRequests.push(savedRequest);
      renderDashboard();
      setFormFeedback('Thanks for reaching out! We will contact you soon to personalize your Ladakh itinerary.');
      clearContactStatus();
      contactForm.reset();
    } catch (error) {
      requestData.isLocal = true;
      saveLocalContactRequest(requestData);
      renderDashboard();
      setFormFeedback('Your request was saved locally because the contact service is offline.', false);
      showContactStatus('Offline mode: requests are saved locally until the backend returns.', true);
      console.warn('Contact submission failed:', error);
    }
  });
}

if (dashboardLoginBtn && dashboardPassword) {
  dashboardLoginBtn.addEventListener('click', unlockDashboard);
  dashboardPassword.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      unlockDashboard();
    }
  });
}

if (dashboardLogout) {
  dashboardLogout.addEventListener('click', lockDashboard);
}

window.addEventListener('scroll', () => {
  document.body.classList.toggle('scrolled', window.scrollY > 20);
});

renderDashboard();
