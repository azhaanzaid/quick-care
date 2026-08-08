/**
 * QuickCare — Symptom to Remedy Lookup Tool
 * Clean Front-End Controller (HTML5 / CSS3 / ES6+ JS)
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- Main Application State ---
  let remedies = [];
  let currentFilter = 'all';
  let currentSearch = '';
  let currentSort = 'name-asc';
  let currentView = 'grid'; // 'grid' | 'table'
  let deleteTargetId = null;

  // --- DOM Elements ---
  const remediesContainer = document.getElementById('remediesContainer');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');
  const sortSelect = document.getElementById('sortSelect');
  const viewGridBtn = document.getElementById('viewGridBtn');
  const viewTableBtn = document.getElementById('viewTableBtn');
  const openAddModalBtn = document.getElementById('openAddModalBtn');
  const resetSeedBtn = document.getElementById('resetSeedBtn');
  const exportJsonBtn = document.getElementById('exportJsonBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');

  // Modal Elements
  const entryModal = document.getElementById('entryModal');
  const modalTitle = document.getElementById('modalTitle');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const entryForm = document.getElementById('entryForm');
  const entryIdInput = document.getElementById('entryId');
  const symptomInput = document.getElementById('symptomInput');
  const severitySelect = document.getElementById('severitySelect');
  const remedyInput = document.getElementById('remedyInput');
  const symptomError = document.getElementById('symptomError');
  const remedyError = document.getElementById('remedyError');

  // Delete Modal Elements
  const deleteModal = document.getElementById('deleteModal');
  const deleteSymptomName = document.getElementById('deleteSymptomName');
  const closeDeleteModalBtn = document.getElementById('closeDeleteModalBtn');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  // Stats Counters
  const statTotal = document.getElementById('statTotal');
  const statMild = document.getElementById('statMild');
  const statModerate = document.getElementById('statModerate');
  const statUrgent = document.getElementById('statUrgent');
  const countAll = document.getElementById('countAll');
  const countMild = document.getElementById('countMild');
  const countModerate = document.getElementById('countModerate');
  const countUrgent = document.getElementById('countUrgent');

  // --- Initializer ---
  async function init() {
    initTheme();
    await loadRemediesData();
    setupEventListeners();
    render();
  }

  // --- Theme Controller ---
  function initTheme() {
    const savedTheme = localStorage.getItem('quickcare_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
  }

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('quickcare_theme', newTheme);
    updateThemeIcon(newTheme);
    showToast(`Switched to ${newTheme} mode`, 'info');
  }

  function updateThemeIcon(theme) {
    themeToggleBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  // --- Data Loading & Storage Engine ---
  async function loadRemediesData() {
    // 1. Check if user already has saved symptoms in browser storage
    const savedData = localStorage.getItem('quickcare_remedies_store');
    if (savedData) {
      try {
        remedies = JSON.parse(savedData);
        return;
      } catch (e) {
        console.error("Error parsing saved browser data", e);
      }
    }

    // 2. Otherwise load initial data from remedies.json
    try {
      const response = await fetch('remedies.json');
      if (response.ok) {
        remedies = await response.json();
        saveToStorage();
        return;
      }
    } catch (e) {
      console.warn("Could not fetch remedies.json, loading initial defaults.");
    }

    // Fallback seed array
    remedies = [
      { id: 1, symptom: "Headache", remedy: "Rest in a dark room, stay hydrated, apply cold compress.", severity: "mild" },
      { id: 2, symptom: "Mild Fever", remedy: "Rest, fluids, monitor temperature.", severity: "mild" },
      { id: 3, symptom: "Chest Pain", remedy: "Seek immediate medical attention!", severity: "urgent" }
    ];
    saveToStorage();
  }

  // Save state to localStorage so new symptoms stay stored forever
  function saveToStorage() {
    localStorage.setItem('quickcare_remedies_store', JSON.stringify(remedies));
  }

  // Reset back to remedies.json seed data
  async function resetToSeedData() {
    localStorage.removeItem('quickcare_remedies_store');
    await loadRemediesData();
    render();
    showToast('Reset to original seed data!', 'success');
  }

  // Export updated JSON file containing all added symptoms
  function exportUpdatedJson() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(remedies, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "remedies.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Exported updated remedies.json with all added symptoms!', 'success');
  }

  // --- Filter, Search, & Sort Logic ---
  function getFilteredAndSortedRemedies() {
    return remedies
      .filter(item => {
        // Filter by Severity
        if (currentFilter !== 'all' && item.severity !== currentFilter) {
          return false;
        }

        // Live Search (case-insensitive match on symptom or remedy)
        if (currentSearch.trim() !== '') {
          const query = currentSearch.toLowerCase().trim();
          const matchSymptom = item.symptom.toLowerCase().includes(query);
          const matchRemedy = item.remedy.toLowerCase().includes(query);
          return matchSymptom || matchRemedy;
        }

        return true;
      })
      .sort((a, b) => {
        if (currentSort === 'name-asc') {
          return a.symptom.localeCompare(b.symptom);
        } else if (currentSort === 'name-desc') {
          return b.symptom.localeCompare(a.symptom);
        } else if (currentSort === 'severity-desc') {
          const severityWeight = { urgent: 3, moderate: 2, mild: 1 };
          return severityWeight[b.severity] - severityWeight[a.severity];
        } else if (currentSort === 'severity-asc') {
          const severityWeight = { urgent: 3, moderate: 2, mild: 1 };
          return severityWeight[a.severity] - severityWeight[b.severity];
        }
        return 0;
      });
  }

  // --- UI Rendering Engine ---
  function render() {
    updateStats();
    const filteredList = getFilteredAndSortedRemedies();

    if (filteredList.length === 0) {
      remediesContainer.style.display = 'none';
      emptyState.style.display = 'block';
    } else {
      emptyState.style.display = 'none';
      remediesContainer.style.display = currentView === 'grid' ? 'grid' : 'block';

      if (currentView === 'grid') {
        renderGridView(filteredList);
      } else {
        renderTableView(filteredList);
      }
    }
  }

  function updateStats() {
    const total = remedies.length;
    const mild = remedies.filter(r => r.severity === 'mild').length;
    const moderate = remedies.filter(r => r.severity === 'moderate').length;
    const urgent = remedies.filter(r => r.severity === 'urgent').length;

    statTotal.textContent = total;
    statMild.textContent = mild;
    statModerate.textContent = moderate;
    statUrgent.textContent = urgent;

    countAll.textContent = total;
    countMild.textContent = mild;
    countModerate.textContent = moderate;
    countUrgent.textContent = urgent;
  }

  function renderGridView(items) {
    remediesContainer.className = 'remedies-grid';
    remediesContainer.innerHTML = items.map(item => `
      <article class="remedy-card ${escapeHtml(item.severity)}" data-id="${item.id}">
        <div class="card-header">
          <h3 class="symptom-title">${escapeHtml(item.symptom)}</h3>
          <span class="severity-badge ${escapeHtml(item.severity)}">
            <span class="severity-dot"></span>
            ${escapeHtml(item.severity)}
          </span>
        </div>
        <div class="remedy-body">
          <div class="remedy-label">Suggested Remedy</div>
          <p class="remedy-text">${escapeHtml(item.remedy)}</p>
        </div>
        <div class="card-actions">
          <button class="btn-card-action copy-btn" onclick="copyRemedyText('${escapeHtml(item.remedy)}')">
            📋 Copy
          </button>
          <div class="action-btn-group">
            <button class="btn-card-action edit-btn" onclick="openEditModal(${item.id})">
              ✏️ Edit
            </button>
            <button class="btn-card-action delete delete-btn" onclick="openDeleteModal(${item.id}, '${escapeHtml(item.symptom)}')">
              🗑️ Delete
            </button>
          </div>
        </div>
      </article>
    `).join('');
  }

  function renderTableView(items) {
    remediesContainer.className = 'remedies-table-wrapper';
    remediesContainer.innerHTML = `
      <table class="remedies-table">
        <thead>
          <tr>
            <th>Symptom</th>
            <th>Severity</th>
            <th>Suggested Remedy</th>
            <th style="text-align: right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><strong style="color: var(--text-primary);">${escapeHtml(item.symptom)}</strong></td>
              <td>
                <span class="severity-badge ${escapeHtml(item.severity)}">
                  <span class="severity-dot"></span>
                  ${escapeHtml(item.severity)}
                </span>
              </td>
              <td style="max-width: 450px; color: var(--text-secondary);">${escapeHtml(item.remedy)}</td>
              <td style="text-align: right; white-space: nowrap;">
                <button class="btn-card-action" onclick="copyRemedyText('${escapeHtml(item.remedy)}')">📋</button>
                <button class="btn-card-action" onclick="openEditModal(${item.id})">✏️</button>
                <button class="btn-card-action delete" onclick="openDeleteModal(${item.id}, '${escapeHtml(item.symptom)}')">🗑️</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  // --- Modal & Form Handlers ---
  window.openAddModal = function() {
    modalTitle.textContent = "Add New Symptom & Remedy";
    entryIdInput.value = "";
    symptomInput.value = "";
    severitySelect.value = "mild";
    remedyInput.value = "";
    clearErrors();
    entryModal.classList.add('active');
    symptomInput.focus();
  };

  window.openEditModal = function(id) {
    const entry = remedies.find(r => r.id === id);
    if (!entry) return;

    modalTitle.textContent = "Edit Symptom Entry";
    entryIdInput.value = entry.id;
    symptomInput.value = entry.symptom;
    severitySelect.value = entry.severity;
    remedyInput.value = entry.remedy;
    clearErrors();
    entryModal.classList.add('active');
    symptomInput.focus();
  };

  function closeModal() {
    entryModal.classList.remove('active');
    clearErrors();
  }

  function clearErrors() {
    symptomInput.classList.remove('error');
    remedyInput.classList.remove('error');
    symptomError.classList.remove('visible');
    remedyError.classList.remove('visible');
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    clearErrors();

    const id = entryIdInput.value ? parseInt(entryIdInput.value, 10) : null;
    const symptom = symptomInput.value.trim();
    const severity = severitySelect.value;
    const remedy = remedyInput.value.trim();

    let hasError = false;

    // Required Field Validation
    if (!symptom) {
      symptomInput.classList.add('error');
      symptomError.textContent = "Symptom name cannot be empty.";
      symptomError.classList.add('visible');
      hasError = true;
    }

    if (!remedy) {
      remedyInput.classList.add('error');
      remedyError.textContent = "Remedy suggestion cannot be empty.";
      remedyError.classList.add('visible');
      hasError = true;
    }

    if (hasError) return;

    // Duplicate Symptom Check
    const duplicate = remedies.find(r => r.symptom.toLowerCase() === symptom.toLowerCase() && r.id !== id);
    if (duplicate) {
      symptomInput.classList.add('error');
      symptomError.textContent = `A symptom named "${symptom}" already exists!`;
      symptomError.classList.add('visible');
      return;
    }

    if (id) {
      // Edit existing entry
      const index = remedies.findIndex(r => r.id === id);
      if (index !== -1) {
        remedies[index] = { id, symptom, remedy, severity };
        showToast(`Updated remedy for "${symptom}"`, 'success');
      }
    } else {
      // Add new entry
      const newId = remedies.length > 0 ? Math.max(...remedies.map(r => r.id)) + 1 : 1;
      const newEntry = { id: newId, symptom, remedy, severity };
      remedies.push(newEntry);
      showToast(`Added "${symptom}" successfully!`, 'success');
    }

    // Permanently save to browser storage!
    saveToStorage();
    closeModal();
    render();
  }

  // --- Delete Handler ---
  window.openDeleteModal = function(id, name) {
    deleteTargetId = id;
    deleteSymptomName.textContent = name;
    deleteModal.classList.add('active');
  };

  function closeDeleteModal() {
    deleteModal.classList.remove('active');
    deleteTargetId = null;
  }

  function confirmDelete() {
    if (deleteTargetId !== null) {
      const deletedEntry = remedies.find(r => r.id === deleteTargetId);
      remedies = remedies.filter(r => r.id !== deleteTargetId);
      saveToStorage();
      closeDeleteModal();
      render();
      if (deletedEntry) {
        showToast(`Deleted symptom "${deletedEntry.symptom}"`, 'warning');
      }
    }
  }

  // --- Copy Remedy Clipboard Helper ---
  window.copyRemedyText = function(text) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Remedy copied to clipboard!', 'info');
    }).catch(err => {
      console.error('Failed to copy', err);
    });
  };

  // --- Toast Notification System ---
  function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const iconMap = {
      success: '✅',
      info: 'ℹ️',
      warning: '⚠️',
      error: '❌'
    };

    toast.innerHTML = `
      <span>${iconMap[type] || 'ℹ️'}</span>
      <span>${escapeHtml(message)}</span>
    `;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // --- Escape HTML Security Utility ---
  function escapeHtml(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // --- Event Listeners Setup ---
  function setupEventListeners() {
    // Search Listener
    searchInput.addEventListener('input', (e) => {
      currentSearch = e.target.value;
      searchClearBtn.classList.toggle('visible', currentSearch.length > 0);
      render();
    });

    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      currentSearch = '';
      searchClearBtn.classList.remove('visible');
      render();
    });

    clearFiltersBtn.addEventListener('click', () => {
      searchInput.value = '';
      currentSearch = '';
      currentFilter = 'all';
      document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      document.querySelector('.pill[data-filter="all"]').classList.add('active');
      searchClearBtn.classList.remove('visible');
      render();
    });

    // Filter Pills
    document.querySelectorAll('.pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentFilter = pill.getAttribute('data-filter');
        render();
      });
    });

    // Sort Selector
    sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      render();
    });

    // View Toggles
    viewGridBtn.addEventListener('click', () => {
      currentView = 'grid';
      viewGridBtn.classList.add('active');
      viewTableBtn.classList.remove('active');
      render();
    });

    viewTableBtn.addEventListener('click', () => {
      currentView = 'table';
      viewTableBtn.classList.add('active');
      viewGridBtn.classList.remove('active');
      render();
    });

    // Modal Events
    openAddModalBtn.addEventListener('click', window.openAddModal);
    closeModalBtn.addEventListener('click', closeModal);
    cancelModalBtn.addEventListener('click', closeModal);
    entryForm.addEventListener('submit', handleFormSubmit);

    // Delete Modal Events
    closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    confirmDeleteBtn.addEventListener('click', confirmDelete);

    // Header Action Buttons
    resetSeedBtn.addEventListener('click', resetToSeedData);
    exportJsonBtn.addEventListener('click', exportUpdatedJson);
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Close Modals on Backdrop Click or ESC Key
    [entryModal, deleteModal].forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        closeDeleteModal();
      }
    });

    // Clear field error state on typing
    symptomInput.addEventListener('input', () => {
      symptomInput.classList.remove('error');
      symptomError.classList.remove('visible');
    });

    remedyInput.addEventListener('input', () => {
      remedyInput.classList.remove('error');
      remedyError.classList.remove('visible');
    });
  }

  // Launch App
  init();
});