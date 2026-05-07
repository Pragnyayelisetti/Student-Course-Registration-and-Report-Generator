// ===== INITIALIZATION =====
let currentView = 'dashboard';
let timerInterval = null;
let timerTime = 25 * 60; // 25 minutes default
let timerRunning = false;
let currentTaskId = null;

// Initialize app on load
document.addEventListener('DOMContentLoaded', () => {
  try {
    loadTheme();
    setupEventListeners();
    loadTasks();
  } catch (error) {
    console.error('Initialization error:', error);
  }
});

function setupEventListeners() {
  try {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        switchView(e.target.dataset.view);
      });
    });

    // Dark mode toggle
    const darkToggle = document.getElementById('darkModeToggle');
    if (darkToggle) {
      darkToggle.addEventListener('change', toggleDarkMode);
    }

    // Task form
    const taskForm = document.getElementById('taskForm');
    if (taskForm) {
      taskForm.addEventListener('submit', addTask);
    }

    // Search and filters
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', filterTasks);
    }
    
    const filterCat = document.getElementById('filterCategory');
    if (filterCat) {
      filterCat.addEventListener('change', filterTasks);
    }
    
    const filterPri = document.getElementById('filterPriority');
    if (filterPri) {
      filterPri.addEventListener('change', filterTasks);
    }
  } catch (error) {
    console.error('Event listener setup error:', error);
  }
}

// ===== VIEW MANAGEMENT =====
function switchView(view) {
  try {
    currentView = view;
    
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.view === view) btn.classList.add('active');
    });
    
    // Update views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const viewEl = document.getElementById(`${view}-view`);
    if (viewEl) viewEl.classList.add('active');
    
    // Update title
    const titles = {
      dashboard: '📊 Dashboard',
      'all-tasks': '📝 All Tasks',
      today: '📅 Today',
      urgent: '🔥 Urgent',
      archived: '📦 Archived',
      settings: '⚙️ Settings'
    };
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = titles[view] || 'Dashboard';
    
    // Load view-specific content
    if (view === 'dashboard') loadDashboard();
    else if (view === 'all-tasks') loadAllTasks();
    else if (view === 'today') loadTodayTasks();
    else if (view === 'urgent') loadUrgentTasks();
    else if (view === 'archived') loadArchivedTasks();
  } catch (error) {
    console.error('View switch error:', error);
  }
}

// ===== TASK MANAGEMENT =====
async function loadTasks() {
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    // Save to localStorage
    localStorage.setItem('todoAppData', JSON.stringify(data));
    
    // Update current view
    if (currentView === 'dashboard') loadDashboard();
    else if (currentView === 'all-tasks') loadAllTasks();
    
    updateCategoryFilter(data.tasks);
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

async function addTask(e) {
  try {
    e.preventDefault();
    
    const titleEl = document.getElementById('taskTitle');
    const descEl = document.getElementById('taskDescription');
    const priEl = document.getElementById('taskPriority');
    const dateEl = document.getElementById('taskDueDate');
    const catEl = document.getElementById('taskCategory');
    const tagEl = document.getElementById('taskTags');
    const recEl = document.getElementById('taskRecurring');
    
    if (!titleEl) return;
    
    const title = titleEl.value.trim();
    const description = descEl ? descEl.value.trim() : '';
    const priority = priEl ? priEl.value : 'medium';
    const dueDate = dateEl ? dateEl.value : null;
    const category = catEl ? catEl.value : 'General';
    const tags = tagEl ? tagEl.value.split(',').map(t => t.trim()).filter(t => t) : [];
    const recurring = recEl ? recEl.value : 'none';
    
    if (!title) {
      alert('Please enter a task title');
      return;
    }
    
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        priority,
        dueDate: dueDate || null,
        category,
        tags,
        recurring
      })
    });
    
    if (response.ok) {
      if (e.target) e.target.reset();
      toggleAddTaskModal();
      loadTasks();
      showNotification('Task created successfully! ✨');
    }
  } catch (error) {
    console.error('Error adding task:', error);
  }
}

async function deleteTask(taskId) {
  try {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      loadTasks();
      showNotification('Task deleted');
    }
  } catch (error) {
    console.error('Error deleting task:', error);
  }
}

async function toggleTaskComplete(taskId) {
  try {
    const response = await fetch(`/api/tasks/${taskId}/toggle`, {
      method: 'PUT'
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.task.completed) {
        showNotification(`Task completed! 🎉`);
      }
      loadTasks();
    }
  } catch (error) {
    console.error('Error toggling task:', error);
  }
}

async function archiveTask(taskId) {
  try {
    const response = await fetch(`/api/tasks/${taskId}/archive`, {
      method: 'PUT'
    });
    
    if (response.ok) {
      loadTasks();
      showNotification('Task archived');
    }
  } catch (error) {
    console.error('Error archiving task:', error);
  }
}

// ===== DASHBOARD =====
async function loadDashboard() {
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    const analyticsResponse = await fetch('/api/analytics');
    const analytics = await analyticsResponse.json();
    
    // Update stats
    const statTotal = document.getElementById('statTotal');
    const statCompleted = document.getElementById('statCompleted');
    const statPending = document.getElementById('statPending');
    const statOverdue = document.getElementById('statOverdue');
    
    if (statTotal) statTotal.textContent = data.stats.total;
    if (statCompleted) statCompleted.textContent = data.stats.completed;
    if (statPending) statPending.textContent = data.stats.pending;
    if (statOverdue) statOverdue.textContent = data.stats.overdue;
    
    // Update progress
    const completionRate = data.stats.total > 0 ? 
      Math.round((data.stats.completed / data.stats.total) * 100) : 0;
    
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    
    if (progressFill) progressFill.style.width = completionRate + '%';
    if (progressText) progressText.textContent = `${completionRate}% Complete`;
    
    // Update charts
    updatePriorityChart(analytics.byPriority);
    updateCategoryChart(analytics.byCategory);
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

function updatePriorityChart(byPriority) {
  try {
    const chart = document.getElementById('priorityChart');
    if (!chart) return;
    
    const total = Object.values(byPriority).reduce((a, b) => a + b, 0);
    
    if (total === 0) {
      chart.innerHTML = '<p style="text-align: center; color: #999;">No data</p>';
      return;
    }
    
    let html = '';
    for (const [priority, count] of Object.entries(byPriority)) {
      const percent = Math.round((count / total) * 100);
      const colors = {
        high: '#f56565',
        medium: '#f6ad55',
        low: '#48bb78'
      };
      html += `
        <div style="margin: 10px 0;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
            <span>${priority.charAt(0).toUpperCase() + priority.slice(1)}</span>
            <span>${count}</span>
          </div>
          <div style="height: 8px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
            <div style="height: 100%; width: ${percent}%; background: ${colors[priority]};"></div>
          </div>
        </div>
      `;
    }
    chart.innerHTML = html;
  } catch (error) {
    console.error('Error updating priority chart:', error);
  }
}

function updateCategoryChart(byCategory) {
  try {
    const chart = document.getElementById('categoryChart');
    if (!chart) return;
    
    const total = Object.values(byCategory).reduce((a, b) => a + b, 0);
    
    if (total === 0) {
      chart.innerHTML = '<p style="text-align: center; color: #999;">No data</p>';
      return;
    }
    
    let html = '';
    for (const [category, count] of Object.entries(byCategory)) {
      const percent = Math.round((count / total) * 100);
      html += `
        <div style="margin: 10px 0;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
            <span>${category}</span>
            <span>${count}</span>
          </div>
          <div style="height: 8px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
            <div style="height: 100%; width: ${percent}%; background: #667eea;"></div>
          </div>
        </div>
      `;
    }
    chart.innerHTML = html;
  } catch (error) {
    console.error('Error updating category chart:', error);
  }
}

// ===== ALL TASKS VIEW =====
async function loadAllTasks() {
  try {
    const taskContainer = document.getElementById('tasksContainer');
    if (!taskContainer) return;
    
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    if (data.tasks.length === 0) {
      taskContainer.innerHTML = '<div class="empty-state"><p>No tasks yet! Create one to get started. 🚀</p></div>';
      return;
    }
    
    taskContainer.innerHTML = data.tasks
      .map(task => renderTaskItem(task))
      .join('');
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

function renderTaskItem(task) {
  try {
    const dueDateClass = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed ? 'overdue' : '';
    const priorityClass = task.priority === 'high' ? 'high-priority' : '';
    
    return `
      <div class="task-item ${task.completed ? 'completed' : ''} ${priorityClass} ${dueDateClass}">
        <input 
          type="checkbox" 
          class="task-checkbox" 
          ${task.completed ? 'checked' : ''}
          onchange="toggleTaskComplete(${task.id})"
        >
        <div class="task-content">
          <div class="task-header">
            <h3 class="task-title">${escapeHtml(task.title)}</h3>
          </div>
          ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
          <div class="task-meta">
            <span class="badge badge-priority-${task.priority}">● ${task.priority}</span>
            <span class="badge badge-category">${task.category}</span>
            ${task.tags.map(tag => `<span class="badge badge-tag">#${tag}</span>`).join('')}
            ${task.dueDate ? `<span class="task-due-date ${dueDateClass}">📅 ${formatDate(task.dueDate)}</span>` : ''}
            ${task.recurring !== 'none' ? `<span class="badge">🔁 ${task.recurring}</span>` : ''}
          </div>
        </div>
        <div class="task-actions">
          <button class="btn-action btn-timer" onclick="openTimerModal(${task.id})" title="Start timer">⏱️</button>
          <button class="btn-action btn-archive" onclick="archiveTask(${task.id})" title="Archive">📦</button>
          <button class="btn-action btn-delete" onclick="deleteTask(${task.id})" title="Delete">🗑️</button>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Error rendering task:', error);
    return '';
  }
}

// ===== TODAY TASKS =====
async function loadTodayTasks() {
  try {
    const container = document.getElementById('todayContainer');
    if (!container) return;
    
    const today = new Date().toISOString().split('T')[0];
    
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    const todayTasks = data.tasks.filter(t => 
      t.dueDate === today || (t.createdDate === today && !t.completed)
    );
    
    if (todayTasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No tasks for today! Enjoy your day. 😊</p></div>';
      return;
    }
    
    container.innerHTML = todayTasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error loading today tasks:', error);
  }
}

// ===== URGENT TASKS =====
async function loadUrgentTasks() {
  try {
    const container = document.getElementById('urgentContainer');
    if (!container) return;
    
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    const urgentTasks = data.tasks.filter(t => 
      (t.priority === 'high' || (t.dueDate && new Date(t.dueDate) < new Date())) && !t.completed
    );
    
    if (urgentTasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No urgent tasks! Everything is on track. 🎉</p></div>';
      return;
    }
    
    container.innerHTML = urgentTasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error loading urgent tasks:', error);
  }
}

// ===== ARCHIVED TASKS =====
async function loadArchivedTasks() {
  try {
    const container = document.getElementById('archivedContainer');
    if (!container) return;
    
    const response = await fetch('/api/archived');
    const data = await response.json();
    
    if (data.tasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No archived tasks yet.</p></div>';
      return;
    }
    
    container.innerHTML = data.tasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error loading archived tasks:', error);
  }
}

// ===== FILTERING & SEARCH =====
async function filterTasks() {
  try {
    const searchEl = document.getElementById('searchInput');
    const catEl = document.getElementById('filterCategory');
    const priEl = document.getElementById('filterPriority');
    
    const search = searchEl ? searchEl.value : '';
    const category = catEl ? catEl.value : '';
    const priority = priEl ? priEl.value : '';
    
    let url = '/api/tasks?';
    if (search) url += `search=${encodeURIComponent(search)}&`;
    if (category) url += `category=${encodeURIComponent(category)}&`;
    if (priority) url += `priority=${encodeURIComponent(priority)}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    const container = document.getElementById('tasksContainer');
    if (!container) return;
    
    if (data.tasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No tasks match your filters.</p></div>';
      return;
    }
    
    container.innerHTML = data.tasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error filtering tasks:', error);
  }
}

async function updateCategoryFilter(tasks) {
  try {
    const categories = [...new Set(tasks.map(t => t.category))];
    const select = document.getElementById('filterCategory');
    
    if (!select) return;
    
    const current = select.value;
    select.innerHTML = '<option value="">All Categories</option>' +
      categories.map(c => `<option value="${c}">${c}</option>`).join('');
    select.value = current;
  } catch (error) {
    console.error('Error updating category filter:', error);
  }
}

// ===== MODALS =====
function toggleAddTaskModal() {
  try {
    const modal = document.getElementById('taskModal');
    if (modal) modal.classList.toggle('active');
  } catch (error) {
    console.error('Error toggling modal:', error);
  }
}

function openTimerModal(taskId) {
  try {
    currentTaskId = taskId;
    const modal = document.getElementById('timerModal');
    if (modal) modal.classList.add('active');
    resetTimer();
  } catch (error) {
    console.error('Error opening timer:', error);
  }
}

function closeTimerModal() {
  try {
    stopTimer();
    const modal = document.getElementById('timerModal');
    if (modal) modal.classList.remove('active');
  } catch (error) {
    console.error('Error closing timer:', error);
  }
}

function closeTaskDetailsModal() {
  try {
    const modal = document.getElementById('taskDetailsModal');
    if (modal) modal.classList.remove('active');
  } catch (error) {
    console.error('Error closing details modal:', error);
  }
}

// ===== TIMER FUNCTIONALITY =====
function setTimerDuration(minutes) {
  timerTime = minutes * 60;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  try {
    const minutes = Math.floor(timerTime / 60);
    const seconds = timerTime % 60;
    const display = document.getElementById('timerDisplay');
    if (display) {
      display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
  } catch (error) {
    console.error('Error updating timer:', error);
  }
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  
  timerInterval = setInterval(() => {
    timerTime--;
    updateTimerDisplay();
    
    if (timerTime <= 0) {
      stopTimer();
      showNotification('⏱️ Timer finished! Great work!');
      if (currentTaskId) {
        recordTimeSpent(currentTaskId, 25);
      }
    }
  }, 1000);
}

function pauseTimer() {
  stopTimer();
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerRunning = false;
}

function resetTimer() {
  stopTimer();
  timerTime = 25 * 60;
  updateTimerDisplay();
}

async function recordTimeSpent(taskId, minutes) {
  try {
    await fetch(`/api/tasks/${taskId}/time`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes })
    });
  } catch (error) {
    console.error('Error recording time:', error);
  }
}

// ===== DATA EXPORT/IMPORT =====
async function exportTasks() {
  try {
    const response = await fetch('/api/export');
    const data = await response.json();
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showNotification('Tasks exported successfully! 📥');
  } catch (error) {
    console.error('Error exporting tasks:', error);
  }
}

function importTasks() {
  try {
    const file = document.getElementById('importFile').files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        const response = await fetch('/api/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        
        if (response.ok) {
          loadTasks();
          showNotification('Tasks imported successfully! 📤');
          document.getElementById('importFile').value = '';
        }
      } catch (error) {
        console.error('Error importing tasks:', error);
        alert('Invalid file format');
      }
    };
    reader.readAsText(file);
  } catch (error) {
    console.error('Error in import function:', error);
  }
}

// ===== DARK MODE =====
function toggleDarkMode() {
  try {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', isDark);
  } catch (error) {
    console.error('Error toggling dark mode:', error);
  }
}

function loadTheme() {
  try {
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) {
      document.body.classList.add('dark-mode');
      const toggle = document.getElementById('darkModeToggle');
      if (toggle) toggle.checked = true;
    }
  } catch (error) {
    console.error('Error loading theme:', error);
  }
}

// ===== NOTIFICATIONS =====
function showNotification(message) {
  try {
    const notifEl = document.getElementById('notificationsEnabled');
    const soundEl = document.getElementById('soundEnabled');
    
    // Browser notification if enabled
    if (Notification.permission === 'granted' && notifEl && notifEl.checked) {
      new Notification('TaskMaster', { body: message, icon: '📋' });
    }
    
    // Sound notification if enabled
    if (soundEl && soundEl.checked) {
      playSound();
    }
    
    console.log('✓', message);
  } catch (error) {
    console.error('Error showing notification:', error);
  }
}

function playSound() {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch (error) {
    console.error('Error playing sound:', error);
  }
}

// ===== UTILITIES =====
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return dateStr;
  }
}

async function clearAllData() {
  try {
    if (!confirm('Are you sure? This will delete ALL tasks and archived tasks!')) return;
    
    await fetch('/api/tasks', { method: 'DELETE' });
    loadTasks();
    showNotification('All data cleared');
  } catch (error) {
    console.error('Error clearing data:', error);
  }
}

// Request notification permission
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

// ===== VIEW MANAGEMENT =====
function switchView(view) {
  currentView = view;
  
  // Update navigation
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.view === view) btn.classList.add('active');
  });
  
  // Update views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`${view}-view`).classList.add('active');
  
  // Update title
  const titles = {
    dashboard: '📊 Dashboard',
    'all-tasks': '📝 All Tasks',
    today: '📅 Today',
    urgent: '🔥 Urgent',
    archived: '📦 Archived',
    settings: '⚙️ Settings'
  };
  document.getElementById('pageTitle').textContent = titles[view];
  
  // Load view-specific content
  if (view === 'dashboard') loadDashboard();
  else if (view === 'all-tasks') loadAllTasks();
  else if (view === 'today') loadTodayTasks();
  else if (view === 'urgent') loadUrgentTasks();
  else if (view === 'archived') loadArchivedTasks();
}

// ===== TASK MANAGEMENT =====
async function loadTasks() {
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    // Save to localStorage
    localStorage.setItem('todoAppData', JSON.stringify(data));
    
    // Update current view
    if (currentView === 'dashboard') loadDashboard();
    else if (currentView === 'all-tasks') loadAllTasks();
    
    updateCategoryFilter(data.tasks);
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

async function addTask(e) {
  if (e) e.preventDefault();
  
  const title = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDescription').value.trim();
  const priority = document.getElementById('taskPriority').value;
  const dueDate = document.getElementById('taskDueDate').value;
  const category = document.getElementById('taskCategory').value;
  const tags = document.getElementById('taskTags').value
    .split(',')
    .map(t => t.trim())
    .filter(t => t);
  const recurring = document.getElementById('taskRecurring').value;
  
  if (!title) {
    alert('Please enter a task title');
    return;
  }
  
  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        priority,
        dueDate: dueDate || null,
        category,
        tags,
        recurring
      })
    });
    
    if (response.ok) {
      document.getElementById('taskForm').reset();
      toggleAddTaskModal();
      loadTasks();
      showNotification('Task created successfully! ✨');
    }
  } catch (error) {
    console.error('Error adding task:', error);
  }
}

async function deleteTask(taskId) {
  if (!confirm('Are you sure you want to delete this task?')) return;
  
  try {
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      loadTasks();
      showNotification('Task deleted');
    }
  } catch (error) {
    console.error('Error deleting task:', error);
  }
}

async function toggleTaskComplete(taskId) {
  try {
    const response = await fetch(`/api/tasks/${taskId}/toggle`, {
      method: 'PUT'
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.task.completed) {
        showNotification(`Task completed! 🎉`);
      }
      loadTasks();
    }
  } catch (error) {
    console.error('Error toggling task:', error);
  }
}

async function archiveTask(taskId) {
  try {
    const response = await fetch(`/api/tasks/${taskId}/archive`, {
      method: 'PUT'
    });
    
    if (response.ok) {
      loadTasks();
      showNotification('Task archived');
    }
  } catch (error) {
    console.error('Error archiving task:', error);
  }
}

// ===== DASHBOARD =====
async function loadDashboard() {
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    const analyticsResponse = await fetch('/api/analytics');
    const analytics = await analyticsResponse.json();
    
    // Update stats
    document.getElementById('statTotal').textContent = data.stats.total;
    document.getElementById('statCompleted').textContent = data.stats.completed;
    document.getElementById('statPending').textContent = data.stats.pending;
    document.getElementById('statOverdue').textContent = data.stats.overdue;
    
    // Update progress
    const completionRate = data.stats.total > 0 ? 
      Math.round((data.stats.completed / data.stats.total) * 100) : 0;
    document.getElementById('progressFill').style.width = completionRate + '%';
    document.getElementById('progressText').textContent = `${completionRate}% Complete`;
    
    // Update charts
    updatePriorityChart(analytics.byPriority);
    updateCategoryChart(analytics.byCategory);
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

function updatePriorityChart(byPriority) {
  const chart = document.getElementById('priorityChart');
  const total = Object.values(byPriority).reduce((a, b) => a + b, 0);
  
  if (total === 0) {
    chart.innerHTML = '<p style="text-align: center; color: #999;">No data</p>';
    return;
  }
  
  let html = '';
  for (const [priority, count] of Object.entries(byPriority)) {
    const percent = Math.round((count / total) * 100);
    const colors = {
      high: '#f56565',
      medium: '#f6ad55',
      low: '#48bb78'
    };
    html += `
      <div style="margin: 10px 0;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
          <span>${priority.charAt(0).toUpperCase() + priority.slice(1)}</span>
          <span>${count}</span>
        </div>
        <div style="height: 8px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
          <div style="height: 100%; width: ${percent}%; background: ${colors[priority]};"></div>
        </div>
      </div>
    `;
  }
  chart.innerHTML = html;
}

function updateCategoryChart(byCategory) {
  const chart = document.getElementById('categoryChart');
  const total = Object.values(byCategory).reduce((a, b) => a + b, 0);
  
  if (total === 0) {
    chart.innerHTML = '<p style="text-align: center; color: #999;">No data</p>';
    return;
  }
  
  let html = '';
  for (const [category, count] of Object.entries(byCategory)) {
    const percent = Math.round((count / total) * 100);
    html += `
      <div style="margin: 10px 0;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
          <span>${category}</span>
          <span>${count}</span>
        </div>
        <div style="height: 8px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
          <div style="height: 100%; width: ${percent}%; background: #667eea;"></div>
        </div>
      </div>
    `;
  }
  chart.innerHTML = html;
}

// ===== ALL TASKS VIEW =====
async function loadAllTasks() {
  const taskContainer = document.getElementById('tasksContainer');
  
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    if (data.tasks.length === 0) {
      taskContainer.innerHTML = '<div class="empty-state"><p>No tasks yet! Create one to get started. 🚀</p></div>';
      return;
    }
    
    taskContainer.innerHTML = data.tasks
      .map(task => renderTaskItem(task))
      .join('');
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

function renderTaskItem(task) {
  const dueDateClass = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed ? 'overdue' : '';
  const priorityClass = task.priority === 'high' ? 'high-priority' : '';
  
  return `
    <div class="task-item ${task.completed ? 'completed' : ''} ${priorityClass} ${dueDateClass}">
      <input 
        type="checkbox" 
        class="task-checkbox" 
        ${task.completed ? 'checked' : ''}
        onchange="toggleTaskComplete(${task.id})"
      >
      <div class="task-content">
        <div class="task-header">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
        </div>
        ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
        <div class="task-meta">
          <span class="badge badge-priority-${task.priority}">● ${task.priority}</span>
          <span class="badge badge-category">${task.category}</span>
          ${task.tags.map(tag => `<span class="badge badge-tag">#${tag}</span>`).join('')}
          ${task.dueDate ? `<span class="task-due-date ${dueDateClass}">📅 ${formatDate(task.dueDate)}</span>` : ''}
          ${task.recurring !== 'none' ? `<span class="badge">🔁 ${task.recurring}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-action btn-timer" onclick="openTimerModal(${task.id})" title="Start timer">⏱️</button>
        <button class="btn-action btn-archive" onclick="archiveTask(${task.id})" title="Archive">📦</button>
        <button class="btn-action btn-delete" onclick="deleteTask(${task.id})" title="Delete">🗑️</button>
      </div>
    </div>
  `;
}

// ===== TODAY TASKS =====
async function loadTodayTasks() {
  const container = document.getElementById('todayContainer');
  const today = new Date().toISOString().split('T')[0];
  
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    const todayTasks = data.tasks.filter(t => 
      t.dueDate === today || (t.createdDate === today && !t.completed)
    );
    
    if (todayTasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No tasks for today! Enjoy your day. 😊</p></div>';
      return;
    }
    
    container.innerHTML = todayTasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error loading today tasks:', error);
  }
}

// ===== URGENT TASKS =====
async function loadUrgentTasks() {
  const container = document.getElementById('urgentContainer');
  
  try {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    
    const urgentTasks = data.tasks.filter(t => 
      (t.priority === 'high' || (t.dueDate && new Date(t.dueDate) < new Date())) && !t.completed
    );
    
    if (urgentTasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No urgent tasks! Everything is on track. 🎉</p></div>';
      return;
    }
    
    container.innerHTML = urgentTasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error loading urgent tasks:', error);
  }
}

// ===== ARCHIVED TASKS =====
async function loadArchivedTasks() {
  const container = document.getElementById('archivedContainer');
  
  try {
    const response = await fetch('/api/archived');
    const data = await response.json();
    
    if (data.tasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No archived tasks yet.</p></div>';
      return;
    }
    
    container.innerHTML = data.tasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error loading archived tasks:', error);
  }
}

// ===== FILTERING & SEARCH =====
async function filterTasks() {
  const search = document.getElementById('searchInput').value;
  const category = document.getElementById('filterCategory').value;
  const priority = document.getElementById('filterPriority').value;
  
  try {
    let url = '/api/tasks?';
    if (search) url += `search=${encodeURIComponent(search)}&`;
    if (category) url += `category=${encodeURIComponent(category)}&`;
    if (priority) url += `priority=${encodeURIComponent(priority)}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    const container = document.getElementById('tasksContainer');
    if (data.tasks.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No tasks match your filters.</p></div>';
      return;
    }
    
    container.innerHTML = data.tasks.map(task => renderTaskItem(task)).join('');
  } catch (error) {
    console.error('Error filtering tasks:', error);
  }
}

async function updateCategoryFilter(tasks) {
  const categories = [...new Set(tasks.map(t => t.category))];
  const select = document.getElementById('filterCategory');
  
  const current = select.value;
  select.innerHTML = '<option value="">All Categories</option>' +
    categories.map(c => `<option value="${c}">${c}</option>`).join('');
  select.value = current;
}

// ===== MODALS =====
function toggleAddTaskModal() {
  const modal = document.getElementById('taskModal');
  modal.classList.toggle('active');
}

function openTimerModal(taskId) {
  currentTaskId = taskId;
  const modal = document.getElementById('timerModal');
  modal.classList.add('active');
  resetTimer();
}

function closeTimerModal() {
  stopTimer();
  document.getElementById('timerModal').classList.remove('active');
}

function closeTaskDetailsModal() {
  document.getElementById('taskDetailsModal').classList.remove('active');
}

// ===== TIMER FUNCTIONALITY =====
function setTimerDuration(minutes) {
  timerTime = minutes * 60;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const minutes = Math.floor(timerTime / 60);
  const seconds = timerTime % 60;
  document.getElementById('timerDisplay').textContent = 
    `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  
  timerInterval = setInterval(() => {
    timerTime--;
    updateTimerDisplay();
    
    if (timerTime <= 0) {
      stopTimer();
      showNotification('⏱️ Timer finished! Great work!');
      if (currentTaskId) {
        recordTimeSpent(currentTaskId, 25);
      }
    }
  }, 1000);
}

function pauseTimer() {
  stopTimer();
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerRunning = false;
}

function resetTimer() {
  stopTimer();
  timerTime = 25 * 60;
  updateTimerDisplay();
}

async function recordTimeSpent(taskId, minutes) {
  try {
    await fetch(`/api/tasks/${taskId}/time`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes })
    });
  } catch (error) {
    console.error('Error recording time:', error);
  }
}

// ===== DATA EXPORT/IMPORT =====
async function exportTasks() {
  try {
    const response = await fetch('/api/export');
    const data = await response.json();
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showNotification('Tasks exported successfully! 📥');
  } catch (error) {
    console.error('Error exporting tasks:', error);
  }
}

function importTasks() {
  const file = document.getElementById('importFile').files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result);
      
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        loadTasks();
        showNotification('Tasks imported successfully! 📤');
        document.getElementById('importFile').value = '';
      }
    } catch (error) {
      console.error('Error importing tasks:', error);
      alert('Invalid file format');
    }
  };
  reader.readAsText(file);
}

// ===== DARK MODE =====
function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('darkMode', isDark);
}

function loadTheme() {
  const isDark = localStorage.getItem('darkMode') === 'true';
  if (isDark) {
    document.body.classList.add('dark-mode');
    document.getElementById('darkModeToggle').checked = true;
  }
}

// ===== NOTIFICATIONS =====
function showNotification(message) {
  // Browser notification if enabled
  if (Notification.permission === 'granted' && document.getElementById('notificationsEnabled').checked) {
    new Notification('TaskMaster', { body: message, icon: '📋' });
  }
  
  // Sound notification if enabled
  if (document.getElementById('soundEnabled').checked) {
    playSound();
  }
  
  // Visual toast (optional)
  console.log('✓', message);
}

function playSound() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.value = 800;
  oscillator.type = 'sine';
  
  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.5);
}

// ===== UTILITIES =====
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

async function clearAllData() {
  if (!confirm('Are you sure? This will delete ALL tasks and archived tasks!')) return;
  
  try {
    await fetch('/api/tasks', { method: 'DELETE' });
    loadTasks();
    showNotification('All data cleared');
  } catch (error) {
    console.error('Error clearing data:', error);
  }
}

// Request notification permission
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}
