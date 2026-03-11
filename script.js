// === 1. DATE & GREETING ===
const dateDisplay = document.getElementById('date-display');
const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
dateDisplay.innerText = new Date().toLocaleDateString('en-US', options);

const greeting = document.getElementById('greeting');
const hour = new Date().getHours();
if (hour < 12) greeting.innerText = '👋 Good Morning!';
else if (hour < 18) greeting.innerText = '☀️ Good Afternoon!';
else greeting.innerText = '🌙 Good Evening!';

// === 2. NAVIGATION SWITCHING ===
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');

navItems.forEach(item => {
  item.addEventListener('click', function(e) {
    e.preventDefault();
    navItems.forEach(nav => nav.classList.remove('active'));
    this.classList.add('active');
    pages.forEach(page => page.classList.remove('active'));
    const targetId = this.getAttribute('data-target');
    document.getElementById(targetId).classList.add('active');
  });
});

// === 3. THEME TOGGLE ===
const themeToggle = document.getElementById('themeToggle');
const html = document.documentElement;
const themeIcon = themeToggle.querySelector('i');

const savedTheme = localStorage.getItem('theme') || 'light';
html.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

themeToggle.addEventListener('click', function() {
  const currentTheme = html.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  html.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
  themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// === HELPER FUNCTIONS ===
function formatDisplayDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const options = { month: 'short', day: 'numeric', year: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function formatTime(timeString) {
  if (!timeString) return '--:--';
  try {
    const [hour, minute] = timeString.split(':');
    const h = parseInt(hour);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${minute || '00'} ${ampm}`;
  } catch (e) {
    return '--:--';
  }
}

function showNotification(title, message) {
  const notif = document.createElement('div');
  notif.className = 'app-notification';
  notif.innerHTML = `
    <div class="app-notification-title">${title}</div>
    <div class="app-notification-body">${message}</div>
  `;
  document.body.appendChild(notif);
  setTimeout(() => {
    notif.classList.add('hide');
    setTimeout(() => notif.remove(), 300);
  }, 3000);
}

// === AUTO-START TIMER FEATURE ===
let autoStartInterval = null;

function checkAutoStartTimers() {
  const autoStartEnabled = localStorage.getItem('autoStartEnabled') === 'true';
  if (!autoStartEnabled) return;
  
  const now = new Date();
  const nowTime = now.getTime();
  
  tasks.forEach(task => {
    // Skip if: done, already timed, or timer running
    if (task.done || task.actualTime || activeTimers[task.id]) return;
    
    // Skip if no scheduled time
    if (!task.scheduledDateTime) return;
    
    // Parse task scheduled time
    const taskTime = new Date(task.scheduledDateTime).getTime();
    
    // Check if task time has arrived (within last 2 minutes to catch missed starts)
    const diffMinutes = (nowTime - taskTime) / (1000 * 60);
    if (diffMinutes >= 0 && diffMinutes <= 2) {
      // Find task element by ID instead of index
      const taskElement = document.querySelector(`.task-item button[onclick*="toggleTimer(${task.id})"]`)?.closest('.task-item');
      const timerBtn = taskElement?.querySelector('.btn-timer');
      
      if (timerBtn && !timerBtn.disabled) {
        // Auto-start the timer
        startTimer(task.id, timerBtn);
        
        // Notify user
        showNotification('⏰ Timer Auto-Started', `${task.name} started automatically!`);
        console.log(`Auto-started timer for task ${task.id}: ${task.name}`);
      }
    }
  });
}

function startAutoStartService() {
  if (autoStartInterval) clearInterval(autoStartInterval);
  checkAutoStartTimers(); // Run immediately
  autoStartInterval = setInterval(checkAutoStartTimers, 60000); // Then every minute
}

function stopAutoStartService() {
  if (autoStartInterval) {
    clearInterval(autoStartInterval);
    autoStartInterval = null;
  }
}

// === 4. TASK MANAGEMENT ===
const taskForm = document.getElementById('task-form');
const taskList = document.getElementById('task-list');

let tasks = JSON.parse(localStorage.getItem('myTasks')) || [];

function saveTasks() {
  localStorage.setItem('myTasks', JSON.stringify(tasks));
}

// === RECURRING TASK TOGGLE ===
const recurringCheckbox = document.getElementById('task-recurring');
const recurringOptions = document.getElementById('recurring-options');

if (recurringCheckbox && recurringOptions) {
  recurringCheckbox.addEventListener('change', function() {
    recurringOptions.style.display = this.checked ? 'flex' : 'none';
  });
}

function renderTasks() {
  if (!taskList) return;
  if (!tasks || !Array.isArray(tasks)) {
    taskList.innerHTML = '<p style="color:var(--text-secondary)">No tasks yet</p>';
    return;
  }
  
  taskList.innerHTML = '';
  
  tasks.sort((a, b) => {
    const aDateTime = a.scheduledDateTime || a.scheduledDate || '';
    const bDateTime = b.scheduledDateTime || b.scheduledDate || '';
    return aDateTime.localeCompare(bDateTime);
  });
  
  tasks.forEach(task => {
    if (!task) return;
    
    const div = document.createElement('div');
    div.className = 'card task-item';
    div.style.borderLeftColor = task.done ? '#888' : 'var(--accent-color)';
    div.style.opacity = task.done ? '0.6' : '1';
    
    const scheduledDateStr = task.scheduledDate ? formatDisplayDate(task.scheduledDate) : '';
    const completionDateStr = task.completionDate ? formatDisplayDate(task.completionDate) : '';
    const isLate = task.done && task.completionDate && task.scheduledDate && 
                   task.completionDate > task.scheduledDate;
    
    div.innerHTML = `
      <div class="task-header">
        <div>
          <span class="task-date">📅 ${scheduledDateStr}</span>
          <span class="task-time" style="margin-left: 10px">⏰ ${formatTime(task.scheduledTime)}</span>
        </div>
        <span class="task-category">${task.category || 'Uncategorized'}</span>
      </div>
      <h4 style="text-decoration: ${task.done ? 'line-through' : 'none'}">
  ${task.name}
  ${task.isRecurring ? '<span class="recurring-badge">🔁 Recurring</span>' : ''}
</h4>      <p>Estimated: ${task.duration || 0} mins ${task.actualTime ? `• Actual: ${task.actualTime} mins` : ''}</p>
      ${task.completionDate ? `
        <p class="task-completion ${isLate ? 'late' : ''}">
          ✅ Completed: ${completionDateStr} ${task.completionTime ? `at ${formatTime(task.completionTime)}` : ''}
          ${isLate ? '• Late' : ''}
        </p>
      ` : ''}
      <button class="btn-small ${task.done ? 'btn-done' : ''}" onclick="window.toggleTask(${task.id})" ${task.done ? 'disabled' : ''}>
        ${task.done ? '✓ Completed' : 'Mark Done'}
      </button>
      <button class="btn-small" style="background:#f44336; margin-top:5px;" onclick="window.deleteTask(${task.id})">Delete</button>
      ${!task.done ? `
        <div class="timer-display" id="timer-${task.id}">00:00:00</div>
        <button class="btn-small btn-timer" onclick="toggleTimer(${task.id}, this)">
          <i class="fas fa-play"></i> Start
        </button>
      ` : ''}
    `;
    taskList.appendChild(div);
  });
  
  document.querySelectorAll('.task-item').forEach((el, index) => {
    const task = tasks[index];
    if (task && !el.querySelector('.btn-timer')) {
      addTimerButton(task.id, el);
    }
  });
}

window.toggleTask = function(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  
  task.done = !task.done;
  
  if (task.done) {
    const now = new Date();
    task.completionDate = now.toISOString().split('T')[0];
    task.completionTime = now.toTimeString().slice(0, 5);
    
    if (task.scheduledDate) {
      const scheduled = new Date(task.scheduledDate);
      const completed = new Date(task.completionDate);
      if (completed > scheduled) {
        showNotification('Task Completed (Late)', `${task.name} was due on ${formatDisplayDate(task.scheduledDate)}`);
      } else {
        showNotification('Task Completed! 🎉', `Great job finishing ${task.name} on time!`);
      }
    }
  } else {
    task.completionDate = null;
    task.completionTime = null;
  }
  
  saveTasks();
  renderTasks();
  updateStatsDisplay();
  renderAllTasks();
};

window.deleteTask = function(id) {
  if (!confirm('Delete this task?')) return;
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  updateStatsDisplay();
  renderAllTasks();
};

if (taskForm) {
  taskForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('task-name').value;
    const date = document.getElementById('task-date').value;
    const time = document.getElementById('task-time').value;
    const duration = document.getElementById('task-duration').value;
    const category = document.getElementById('task-category').value;
    
    const newTask = {
  id: Date.now(),
  name: name,
  scheduledDate: date,
  scheduledTime: time,
  scheduledDateTime: `${date}T${time}`,
  duration: parseInt(duration) || 0,
  category: category,
  done: false,
  completionDate: null,
  completionTime: null,
  actualTime: null,
  // NEW: Recurring properties
  isRecurring: recurringCheckbox?.checked || false,
  recurrenceDay: document.getElementById('task-recurrence-day')?.value || null,
  recurrenceEnd: document.getElementById('task-recurrence-end')?.value || null
};
    
    tasks.push(newTask);
    saveTasks();
    renderTasks();
    taskForm.reset();
    
    const dateInput = document.getElementById('task-date');
    if (dateInput) dateInput.valueAsDate = new Date();
    
    showNotification('Task Added!', `${name} scheduled for ${formatDisplayDate(date)}`);
    updateTodaysSchedule();
  });
}

// === 5. TIMER FEATURE ===
let activeTimers = {};

function addTimerButton(taskId, taskElement) {
  const task = tasks.find(t => t.id === taskId);
  if (!task || task.done) return;
  if (taskElement.querySelector('.btn-timer')) return;
  
  const timerDisplay = document.createElement('div');
  timerDisplay.className = 'timer-display';
  timerDisplay.id = `timer-${taskId}`;
  timerDisplay.innerText = '00:00:00';
  
  const timerBtn = document.createElement('button');
  timerBtn.className = 'btn-small btn-timer';
  timerBtn.innerHTML = '<i class="fas fa-play"></i> Start';
  timerBtn.onclick = () => toggleTimer(taskId, timerBtn);
  
  taskElement.appendChild(timerDisplay);
  taskElement.appendChild(timerBtn);
}

function toggleTimer(taskId, btn) {
  if (activeTimers[taskId]) {
    stopTimer(taskId, btn);
  } else {
    startTimer(taskId, btn);
  }
}

function startTimer(taskId, btn) {
  const startTime = Date.now();
  const intervalId = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const display = document.getElementById(`timer-${taskId}`);
    if (display) display.innerText = formatTimeDisplay(elapsed);
  }, 1000);
  
  activeTimers[taskId] = { startTime, intervalId };
  btn.innerHTML = '<i class="fas fa-stop"></i> Stop';
  btn.classList.add('timer-active');
}

function stopTimer(taskId, btn) {
  const timer = activeTimers[taskId];
  if (!timer) return;
  
  clearInterval(timer.intervalId);
  const elapsedSeconds = Math.floor((Date.now() - timer.startTime) / 1000);
  const elapsedMinutes = Math.ceil(elapsedSeconds / 60);
  
  const task = tasks.find(t => t.id === taskId);
  if (task) task.actualTime = elapsedMinutes;
  
  delete activeTimers[taskId];
  
  const display = document.getElementById(`timer-${taskId}`);
  if (display) {
    display.innerText = `✅ Actual: ${formatTimeDisplay(elapsedSeconds)}`;
    display.classList.add('timer-done');
  }
  
  btn.innerHTML = '<i class="fas fa-check"></i> Done';
  btn.classList.remove('timer-active');
  btn.disabled = true;
  
  saveTasks();
  renderTasks();
}

function formatTimeDisplay(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
}

// === 6. STATS & CHARTS ===
let statsChartsBuilt = false;
let currentPeriod = 'week';

function updateStatsDisplay() {
  if (document.getElementById('stats-page')?.classList.contains('active')) {
    if (window.timeChartInstance) window.timeChartInstance.destroy();
    if (window.categoryChartInstance) window.categoryChartInstance.destroy();
    statsChartsBuilt = false;
    updateStatsForPeriod(currentPeriod);
  }
}

function getTasksByPeriod(period) {
  const now = new Date();
  return tasks.filter(task => {
    if (!task.scheduledDate) return false;
    const taskTime = new Date(task.scheduledDate).getTime();
    const nowTime = now.getTime();
    
    switch(period) {
      case 'week':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        return taskTime >= startOfWeek.getTime() && taskTime <= nowTime;
      case 'month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return taskTime >= startOfMonth.getTime() && taskTime <= nowTime;
      case 'year':
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        return taskTime >= startOfYear.getTime() && taskTime <= nowTime;
      default:
        return true;
    }
  });
}

function updateStatsForPeriod(period) {
  currentPeriod = period;
  const periodTasks = getTasksByPeriod(period);
  const completed = periodTasks.filter(t => t.done);
  const total = periodTasks.length;
  const rate = total > 0 ? Math.round((completed.length / total) * 100) : 0;
  
  document.getElementById('completion-rate').innerText = `${rate}%`;
  document.getElementById('total-tasks').innerText = total;
  document.getElementById('completed-tasks').innerText = completed.length;
  
  updateChartsWithData(periodTasks);
}

function updateChartsWithData(periodTasks) {
  const timeCanvas = document.getElementById('timeChart');
  const categoryCanvas = document.getElementById('categoryChart');
  if (!timeCanvas || !categoryCanvas) return;
  
  const isDark = html.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#e0e0e0' : '#333';
  
  if (window.timeChartInstance) window.timeChartInstance.destroy();
  if (window.categoryChartInstance) window.categoryChartInstance.destroy();
  
  const recentTasks = periodTasks.slice(-5);
  const labels = recentTasks.map(t => {
    const date = new Date(t.scheduledDate);
    return `${date.getMonth()+1}/${date.getDate()}`;
  });
  const estData = recentTasks.map(t => parseInt(t.duration) || 0);
  const actData = recentTasks.map(t => parseInt(t.actualTime) || parseInt(t.duration) || 0);
  
  window.timeChartInstance = new Chart(timeCanvas, {
    type: 'bar',
    data: {
      labels: labels.length ? labels : ['No tasks'],
      datasets: [
        { label: 'Estimated', data: estData.length ? estData : [0], backgroundColor: 'rgba(76,175,80,0.7)', borderColor: '#4CAF50', borderWidth: 1 },
        { label: 'Actual', data: actData.length ? actData : [0], backgroundColor: 'rgba(33,150,243,0.7)', borderColor: '#2196F3', borderWidth: 1 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2,
      animation: false,
      plugins: { legend: { labels: { color: textColor, font: { size: window.innerWidth < 600 ? 8 : 10 } }, position: 'bottom' } },
      scales: {
        y: { beginAtZero: true, ticks: { color: textColor }, grid: { display: false } },
        x: { ticks: { color: textColor, font: { size: window.innerWidth < 600 ? 8 : 9 } }, grid: { display: false } }
      }
    }
  });
  
  const cats = {};
  periodTasks.forEach(t => {
    const c = t.category || 'Other';
    const m = parseInt(t.actualTime) || parseInt(t.duration) || 0;
    cats[c] = (cats[c]||0) + m;
  });
  
  window.categoryChartInstance = new Chart(categoryCanvas, {
    type: 'doughnut',
    data: {
      labels: Object.keys(cats).length ? Object.keys(cats) : ['No data'],
      datasets: [{ data: Object.values(cats).length ? Object.values(cats) : [1], backgroundColor: ['#4CAF50','#FF9800','#2196F3','#9C27B0','#F44336'], borderWidth: 0 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 1.5,
      animation: false,
      plugins: { legend: { position: 'bottom', labels: { color: textColor, font: { size: window.innerWidth < 600 ? 8 : 9 } } } },
      cutout: '60%'
    }
  });
  
  statsChartsBuilt = true;
}

document.querySelectorAll('.period-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    updateStatsForPeriod(this.getAttribute('data-period'));
  });
});

document.querySelector('[data-target="stats-page"]')?.addEventListener('click', () => {
  setTimeout(() => {
    if (!statsChartsBuilt) updateStatsForPeriod('week');
  }, 100);
});

// === 7. TASKS PAGE ===
let currentFilter = 'all';
let searchQuery = '';

function renderAllTasks() {
  const container = document.getElementById('all-tasks-list');
  if (!container) return;
  
  let filtered = tasks.filter(task => {
    if (searchQuery && !task.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (currentFilter === 'pending' && task.done) return false;
    if (currentFilter === 'done' && !task.done) return false;
    if (['school','business','freelance','personal'].includes(currentFilter)) {
      if (task.category?.toLowerCase() !== currentFilter) return false;
    }
    return true;
  });
  
  filtered.sort((a, b) => (a.scheduledDateTime || '').localeCompare(b.scheduledDateTime || ''));
  
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>No tasks found</p></div>`;
    return;
  }
  
  container.innerHTML = filtered.map(task => `
    <div class="all-task-item ${task.done ? 'done' : ''}">
      <div class="all-task-header">
        <span class="all-task-time">${formatTime(task.scheduledTime)}</span>
        <span class="all-task-category">${task.category}</span>
      </div>
      <div class="all-task-name ${task.done ? 'done' : ''}">${task.name}</div>
      <div class="all-task-meta">⏱️ Est: ${task.duration}m ${task.actualTime ? `• Actual: ${task.actualTime}m` : ''}</div>
      <div class="all-task-actions">
        <button class="btn-small" onclick="window.toggleTask(${task.id})">${task.done ? '✓ Done' : 'Mark Done'}</button>
        <button class="btn-small" style="background:#f44336" onclick="window.deleteTask(${task.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

document.getElementById('tasks-search')?.addEventListener('input', function() {
  searchQuery = this.value;
  renderAllTasks();
});

document.querySelectorAll('.filter-chip').forEach(chip => {
  chip.addEventListener('click', function() {
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    this.classList.add('active');
    currentFilter = this.getAttribute('data-filter');
    renderAllTasks();
  });
});

document.querySelector('[data-target="tasks-page"]')?.addEventListener('click', () => {
  setTimeout(renderAllTasks, 150);
});

// === 8. CALENDAR PAGE ===
// === GENERATE RECURRING TASK INSTANCES ===
function getRecurringTaskInstances(task, year, month) {
  if (!task.isRecurring || !task.recurrenceDay) return [];
  
  const instances = [];
  const recurrenceEnd = task.recurrenceEnd ? new Date(task.recurrenceEnd) : new Date(year, month + 1, 0);
  
  // Get all days in the target month that match the recurrence day
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  for (let day = 1; day <= daysInMonth; day++) {
    const taskDate = new Date(year, month, day);
    
    // Check if this day matches the recurrence day (0=Sunday, 1=Monday, etc.)
    if (taskDate.getDay() === parseInt(task.recurrenceDay)) {
      // Check if within end date
      if (taskDate <= recurrenceEnd) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        instances.push({
          ...task,
          scheduledDate: dateStr,
          scheduledDateTime: `${dateStr}T${task.scheduledTime}`,
          isRecurringInstance: true
        });
      }
    }
  }
  
  return instances;
}
let currentCalDate = new Date();
let selectedCalDate = null;

function generateCalendar(year, month) {
  const calDays = document.getElementById('cal-days');
  const monthTitle = document.getElementById('current-month');
  if (!calDays || !monthTitle) return;
  
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  monthTitle.innerText = `${monthNames[month]} ${year}`;
  calDays.innerHTML = '';
  
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
  
  for (let i = firstDay - 1; i >= 0; i--) {
    calDays.appendChild(createCalDay(daysInPrevMonth - i, true, year, month - 1));
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = isCurrentMonth && day === today.getDate();
    calDays.appendChild(createCalDay(day, false, year, month, isToday));
  }
  
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const nextDays = totalCells - (firstDay + daysInMonth);
  for (let day = 1; day <= nextDays; day++) {
    calDays.appendChild(createCalDay(day, true, year, month + 1));
  }
}

function createCalDay(dayNum, isOtherMonth, year, month, isToday = false) {
  const dayEl = document.createElement('div');
  dayEl.className = `cal-day ${isOtherMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`;
  
  // Handle month overflow
  let actualYear = year;
  let actualMonth = month;
  if (month < 0) { actualMonth = 11; actualYear--; }
  if (month > 11) { actualMonth = 0; actualYear++; }
  
  const dateStr = `${actualYear}-${String(actualMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
  dayEl.dataset.date = dateStr;
  
  // Count tasks for this day (including recurring instances)
  const dayTasks = tasks.filter(t => {
    // Regular tasks
    if (t.scheduledDate === dateStr) return true;
    
    // Recurring task instances
    if (t.isRecurring && t.recurrenceDay) {
      const instances = getRecurringTaskInstances(t, year, month);
      return instances.some(inst => inst.scheduledDate === dateStr);
    }
    
    return false;
  });
  
  // Day number
  const numEl = document.createElement('div');
  numEl.className = 'cal-day-number';
  numEl.innerText = dayNum;
  dayEl.appendChild(numEl);
  
  // Task dots
  if (dayTasks.length > 0) {
    const tasksEl = document.createElement('div');
    tasksEl.className = 'cal-day-tasks';
    dayTasks.slice(0, 4).forEach(task => {
      const dot = document.createElement('div');
      dot.className = `cal-task-dot ${task.category?.toLowerCase() || 'personal'}`;
      dot.title = task.name;
      tasksEl.appendChild(dot);
    });
    if (dayTasks.length > 4) {
      const more = document.createElement('small');
      more.innerText = `+${dayTasks.length - 4}`;
      more.style.fontSize = '10px';
      tasksEl.appendChild(more);
    }
    dayEl.appendChild(tasksEl);
  }
  
  // Click handler
  dayEl.addEventListener('click', () => showDayTasks(dateStr, dayTasks));
  
  return dayEl;
}


function showDayTasks(dateStr, dayTasks) {
  selectedCalDate = dateStr;
  const titleEl = document.getElementById('selected-date-title');
  const listEl = document.getElementById('selected-day-list');
  if (!titleEl || !listEl) return;
  
  const dateObj = new Date(dateStr);
  titleEl.innerText = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  
  if (!dayTasks || dayTasks.length === 0) {
    dayTasks = tasks.filter(t => t.scheduledDate === dateStr);
  }
  
  if (dayTasks.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-secondary)">No tasks for this day</p>';
    return;
  }
  
  listEl.innerHTML = dayTasks.map(task => `
    <div class="selected-task-item ${task.done ? 'done' : ''}">
      <div class="selected-task-name ${task.done ? 'done' : ''}">${task.name}</div>
      <div class="selected-task-meta">⏰ ${task.scheduledTime ? formatTime(task.scheduledTime) : 'All day'} • ${task.category || 'Uncategorized'} • ⏱️ ${task.duration}m</div>
    </div>
  `).join('');
}

document.getElementById('prev-month')?.addEventListener('click', () => {
  currentCalDate.setMonth(currentCalDate.getMonth() - 1);
  generateCalendar(currentCalDate.getFullYear(), currentCalDate.getMonth());
});

document.getElementById('next-month')?.addEventListener('click', () => {
  currentCalDate.setMonth(currentCalDate.getMonth() + 1);
  generateCalendar(currentCalDate.getFullYear(), currentCalDate.getMonth());
});

document.querySelector('[data-target="calendar-page"]')?.addEventListener('click', () => {
  setTimeout(() => {
    generateCalendar(currentCalDate.getFullYear(), currentCalDate.getMonth());
    if (!selectedCalDate) {
      const todayStr = new Date().toISOString().split('T')[0];
      showDayTasks(todayStr, tasks.filter(t => t.scheduledDate === todayStr));
    }
  }, 150);
});

// === 9. NOTIFICATIONS ===
let notificationInterval = null;
let notifiedTasks = new Set();

function requestNotificationPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission !== 'denied') Notification.requestPermission();
  return Notification.permission === 'granted';
}

function isQuietHours() {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 6;
}

function checkReminders() {
  const notifyEnabled = localStorage.getItem('notificationsEnabled') === 'true';
  const quietEnabled = localStorage.getItem('quietHoursEnabled') !== 'false';
  if (!notifyEnabled || (quietEnabled && isQuietHours())) return;
  
  const now = new Date();
  tasks.forEach(task => {
    if (task.done || notifiedTasks.has(task.id) || !task.scheduledDateTime) return;
    const taskTime = new Date(task.scheduledDateTime);
    const diffMin = (taskTime - now) / (1000 * 60);
    if (diffMin > 55 && diffMin < 65) {
      new Notification('⏰ Task Reminder', { body: `${task.name} starts soon!` });
      notifiedTasks.add(task.id);
    }
  });
}

document.addEventListener('DOMContentLoaded', function() {
  // Inside document.addEventListener('DOMContentLoaded', function() { ...

  // === AUTO-START TOGGLE ===
  const autoStartToggle = document.getElementById('auto-start-toggle');
  if (autoStartToggle) {
    autoStartToggle.checked = localStorage.getItem('autoStartEnabled') === 'true';
    autoStartToggle.addEventListener('change', function() {
      localStorage.setItem('autoStartEnabled', this.checked);
      if (this.checked) {
        startAutoStartService();
        showNotification('✅ Auto-start enabled', 'Timers will start automatically at scheduled time');
      } else {
        stopAutoStartService();
      }
    });
  }
  
  // Initialize auto-start if enabled
  if (localStorage.getItem('autoStartEnabled') === 'true') {
    startAutoStartService();
  }

// Initialize auto-start if enabled
if (localStorage.getItem('autoStartEnabled') === 'true') {
  startAutoStartService();
}

// ... rest of existing code
  const dateInput = document.getElementById('task-date');
  if (dateInput) dateInput.valueAsDate = new Date();
  
  const notifyToggle = document.getElementById('notify-toggle');
  const quietToggle = document.getElementById('quiet-hours-toggle');
  
  if (notifyToggle) {
    notifyToggle.checked = localStorage.getItem('notificationsEnabled') === 'true';
    notifyToggle.addEventListener('change', function() {
      localStorage.setItem('notificationsEnabled', this.checked);
      if (this.checked) {
        requestNotificationPermission();
        if (notificationInterval) clearInterval(notificationInterval);
        checkReminders();
        notificationInterval = setInterval(checkReminders, 60000);
      } else {
        if (notificationInterval) clearInterval(notificationInterval);
      }
    });
  }
  
  if (quietToggle) {
    quietToggle.checked = localStorage.getItem('quietHoursEnabled') !== 'false';
    quietToggle.addEventListener('change', () => {
      localStorage.setItem('quietHoursEnabled', quietToggle.checked);
    });
  }
  
  document.getElementById('test-notify-btn')?.addEventListener('click', function() {
    if (requestNotificationPermission()) {
      new Notification('🔔 Test', { body: 'Notifications working!' });
    }
  });
  
  document.getElementById('clear-data-btn')?.addEventListener('click', function() {
    if (confirm('⚠️ Delete ALL data?')) {
      localStorage.clear();
      location.reload();
    }
  });
  
  if (localStorage.getItem('notificationsEnabled') === 'true') {
    requestNotificationPermission();
    checkReminders();
    notificationInterval = setInterval(checkReminders, 60000);
  }
});

// === 10. HOME PAGE ===
function updateTodaysSchedule() {
  const container = document.getElementById('today-schedule-list');
  if (!container) return;
  
  const today = new Date().toISOString().split('T')[0];
  const todaysTasks = tasks.filter(task => task.scheduledDate === today);
  todaysTasks.sort((a, b) => (a.scheduledTime || '').localeCompare(b.scheduledTime || ''));
  
  if (todaysTasks.length === 0) {
    container.innerHTML = '<p style="color:var(--text-secondary)">No tasks scheduled for today</p>';
    return;
  }
  
  container.innerHTML = todaysTasks.map(task => `
    <div class="schedule-item">
      <span class="time">${formatTime(task.scheduledTime)}</span>
      <span class="task">${task.name} ${task.category ? `(${task.category})` : ''}</span>
    </div>
  `).join('');
}

function updateHomeNextTask() {
  const nextTaskEl = document.getElementById('home-next-task');
  const homeTimerBtn = document.getElementById('home-start-timer');
  if (!nextTaskEl || !homeTimerBtn) return;
  
  const now = new Date().toISOString().slice(0, 16);
  const pendingTask = tasks.find(t => !t.done && t.scheduledDateTime >= now);
  
  if (pendingTask) {
    nextTaskEl.innerText = `${pendingTask.name} (Est: ${pendingTask.duration}m)`;
    homeTimerBtn.style.display = 'inline-block';
    homeTimerBtn.onclick = () => document.querySelector('[data-target="daily-page"]').click();
  } else {
    nextTaskEl.innerText = 'No pending tasks 🎉';
    homeTimerBtn.style.display = 'none';
  }
  updateTodaysSchedule();
}

document.querySelector('[data-target="home-page"]')?.addEventListener('click', () => {
  setTimeout(updateHomeNextTask, 150);
});

document.getElementById('floating-add')?.addEventListener('click', function() {
  const dailyNav = document.querySelector('[data-target="daily-page"]');
  if (dailyNav) {
    dailyNav.click();
    setTimeout(() => {
      const taskInput = document.getElementById('task-name');
      if (taskInput) {
        taskInput.focus();
        taskInput.style.borderColor = '#4CAF50';
        setTimeout(() => taskInput.style.borderColor = '', 2000);
      }
    }, 200);
  }
});

// === 11. RESIZE HANDLER ===
let resizeTimeout;
window.addEventListener('resize', function() {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    if (window.timeChartInstance) window.timeChartInstance.resize();
    if (window.categoryChartInstance) window.categoryChartInstance.resize();
  }, 250);
});

// === INITIAL RENDER ===
// === SINGLE saveTasks WRAPPER (Keep this one) ===
const originalSaveTasks = saveTasks;
saveTasks = function() {
  originalSaveTasks();
  
  // Update pages if visible
  if (document.getElementById('tasks-page')?.classList.contains('active')) {
    renderAllTasks();
  }
  if (document.getElementById('calendar-page')?.classList.contains('active')) {
    generateCalendar(currentCalDate.getFullYear(), currentCalDate.getMonth());
    if (selectedCalDate) {
      const dayTasks = tasks.filter(t => t.scheduledDate === selectedCalDate);
      showDayTasks(selectedCalDate, dayTasks);
    }
  }
  updateTodaysSchedule();
  updateHomeNextTask();
};
renderTasks();
updateTodaysSchedule();