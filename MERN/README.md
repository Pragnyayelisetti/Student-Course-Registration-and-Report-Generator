# Todo App with Express and CSS

A full-stack todo application built with Express.js backend and modern HTML/CSS/JavaScript frontend.

## Features

✅ Add, edit, and delete tasks
✅ Mark tasks as complete with visual feedback
✅ Real-time statistics (total, completed, pending tasks)
✅ Beautiful responsive UI with gradient design
✅ RESTful API
✅ Persistent task management

## Project Structure

```
.
├── server.js           # Express server with REST API
├── package.json        # Project dependencies
├── public/
│   ├── index.html      # Main HTML file
│   ├── style.css       # Styling
│   └── app.js          # Frontend JavaScript
├── index.js            # Todo app functions (Node.js version)
├── demo.js
├── user.js
└── index.css           # Original CSS file
```

## Installation & Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Server**
   
   For development (with auto-reload):
   ```bash
   npm run dev
   ```
   
   Or for production:
   ```bash
   npm start
   ```

3. **Open in Browser**
   
   Navigate to: `http://localhost:3000`

## API Endpoints

### Get all tasks
```
GET /api/tasks
```

### Add a new task
```
POST /api/tasks
Content-Type: application/json

{
  "task": "Your task here"
}
```

### Mark task as complete
```
PUT /api/tasks/:index/complete
```

### Update a task
```
PUT /api/tasks/:index
Content-Type: application/json

{
  "task": "Updated task"
}
```

### Delete a task
```
DELETE /api/tasks/:index
```

### Clear all tasks
```
DELETE /api/tasks
```

## Technologies Used

- **Backend**: Node.js, Express.js
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Design**: Modern gradient UI, responsive design

## Browser Compatibility

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## How to Use

1. Type a task in the input field
2. Click "Add Task" or press Enter
3. Check the checkbox to mark a task as complete
4. Click "Delete" to remove a task
5. Use "Clear All" to delete all tasks at once
6. View statistics in real-time at the top

Enjoy! 🚀
