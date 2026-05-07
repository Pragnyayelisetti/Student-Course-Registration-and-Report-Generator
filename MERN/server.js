const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Enhanced todo database with all features
let todolist = [];
let archivedTasks = [];
let taskIdCounter = 1;

// Initialize with sample data
function initializeSampleData() {
  todolist = [];
  taskIdCounter = 1;
}

// Helper to get current date
function getCurrentDate() {
  return new Date().toISOString().split('T')[0];
}

// Routes for API

// Get all tasks with filters
app.get('/api/tasks', (req, res) => {
  const { category, priority, search, status } = req.query;
  
  let filtered = [...todolist];
  
  if (category) filtered = filtered.filter(t => t.category === category);
  if (priority) filtered = filtered.filter(t => t.priority === priority);
  if (status === 'completed') filtered = filtered.filter(t => t.completed);
  if (status === 'pending') filtered = filtered.filter(t => !t.completed);
  if (search) {
    filtered = filtered.filter(t => 
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()))
    );
  }
  
  const stats = {
    total: todolist.length,
    completed: todolist.filter(t => t.completed).length,
    pending: todolist.filter(t => !t.completed).length,
    highPriority: todolist.filter(t => t.priority === 'high' && !t.completed).length,
    overdue: todolist.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !t.completed).length,
  };
  
  res.json({ 
    tasks: filtered,
    archivedCount: archivedTasks.length,
    stats
  });
});

// Get categories
app.get('/api/categories', (req, res) => {
  const categories = [...new Set(todolist.map(t => t.category))];
  res.json({ categories });
});

// Get analytics
app.get('/api/analytics', (req, res) => {
  const byCategory = {};
  const byPriority = { high: 0, medium: 0, low: 0 };
  let totalTimeSpent = 0;
  
  todolist.forEach(task => {
    byCategory[task.category] = (byCategory[task.category] || 0) + 1;
    byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;
    totalTimeSpent += task.timeSpent || 0;
  });
  
  const completedToday = todolist.filter(t => 
    t.completed && t.completedDate === getCurrentDate()
  ).length;
  
  res.json({
    byCategory,
    byPriority,
    totalTimeSpent,
    completedToday,
    completionRate: todolist.length > 0 ? 
      Math.round((todolist.filter(t => t.completed).length / todolist.length) * 100) : 0,
    archivedTasks: archivedTasks.length
  });
});

// Add new task
app.post('/api/tasks', (req, res) => {
  const { title, description, priority, dueDate, category, tags, recurring } = req.body;
  
  if (!title) {
    return res.status(400).json({ success: false, message: 'Title is required.' });
  }
  
  const newTask = {
    id: taskIdCounter++,
    title,
    description: description || '',
    priority: priority || 'medium',
    dueDate: dueDate || null,
    category: category || 'General',
    tags: tags || [],
    recurring: recurring || 'none',
    subtasks: [],
    completed: false,
    completedDate: null,
    createdDate: getCurrentDate(),
    timeSpent: 0,
    timerRunning: false,
  };
  
  todolist.push(newTask);
  res.json({ success: true, message: 'Task added.', task: newTask });
});

// Update task
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { title, description, priority, dueDate, category, tags, recurring } = req.body;
  
  const task = todolist.find(t => t.id == id);
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  if (title) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (category) task.category = category;
  if (tags) task.tags = tags;
  if (recurring) task.recurring = recurring;
  
  res.json({ success: true, message: 'Task updated.', task });
});

// Toggle task completion
app.put('/api/tasks/:id/toggle', (req, res) => {
  const { id } = req.params;
  const task = todolist.find(t => t.id == id);
  
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  task.completed = !task.completed;
  task.completedDate = task.completed ? getCurrentDate() : null;
  
  res.json({ success: true, message: 'Task toggled.', task });
});

// Add subtask
app.post('/api/tasks/:id/subtasks', (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  
  const task = todolist.find(t => t.id == id);
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  const subtask = {
    id: Date.now(),
    title,
    completed: false,
  };
  
  task.subtasks.push(subtask);
  res.json({ success: true, message: 'Subtask added.', task });
});

// Toggle subtask
app.put('/api/tasks/:id/subtasks/:subtaskId', (req, res) => {
  const { id, subtaskId } = req.params;
  
  const task = todolist.find(t => t.id == id);
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  const subtask = task.subtasks.find(s => s.id == subtaskId);
  if (!subtask) {
    return res.status(404).json({ success: false, message: 'Subtask not found.' });
  }
  
  subtask.completed = !subtask.completed;
  res.json({ success: true, message: 'Subtask toggled.', task });
});

// Update time spent
app.put('/api/tasks/:id/time', (req, res) => {
  const { id } = req.params;
  const { minutes } = req.body;
  
  const task = todolist.find(t => t.id == id);
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  task.timeSpent = (task.timeSpent || 0) + minutes;
  res.json({ success: true, message: 'Time updated.', task });
});

// Archive task
app.put('/api/tasks/:id/archive', (req, res) => {
  const { id } = req.params;
  const index = todolist.findIndex(t => t.id == id);
  
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  const archivedTask = todolist.splice(index, 1)[0];
  archivedTasks.push(archivedTask);
  
  res.json({ success: true, message: 'Task archived.' });
});

// Get archived tasks
app.get('/api/archived', (req, res) => {
  res.json({ tasks: archivedTasks });
});

// Delete task permanently
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const index = todolist.findIndex(t => t.id == id);
  
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }
  
  todolist.splice(index, 1);
  res.json({ success: true, message: 'Task deleted.' });
});

// Clear all tasks
app.delete('/api/tasks', (req, res) => {
  todolist = [];
  res.json({ success: true, message: 'All tasks cleared.' });
});

// Export tasks
app.get('/api/export', (req, res) => {
  const data = {
    tasks: todolist,
    archived: archivedTasks,
    exportDate: new Date().toISOString(),
  };
  
  res.json(data);
});

// Import tasks
app.post('/api/import', (req, res) => {
  const { tasks, archived } = req.body;
  
  if (Array.isArray(tasks)) {
    todolist = tasks;
    taskIdCounter = Math.max(...tasks.map(t => t.id), 0) + 1;
  }
  
  if (Array.isArray(archived)) {
    archivedTasks = archived;
  }
  
  res.json({ success: true, message: 'Tasks imported.' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 World-Class Todo App running on http://localhost:${PORT}`);
  initializeSampleData();
});
// coderabbit test
