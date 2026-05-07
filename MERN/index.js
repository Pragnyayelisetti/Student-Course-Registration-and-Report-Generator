// todo app with add, remove, list, search, mark complete, edit, and more functionality
const todolist = [];
const completedTasks = new Set();

function addTask(task) {
  todolist.push(task);
  console.log(`Task "${task}" added to the list.`);
}

function removeTask(task) {
  const index = todolist.indexOf(task);
  if (index > -1) {
    todolist.splice(index, 1);
    completedTasks.delete(task);
    console.log(`Task "${task}" removed from the list.`);
  } else {
    console.log(`Task "${task}" not found in the list.`);
  }
}

function listTasks() {
  if (todolist.length === 0) {
    console.log("No tasks in the list.");
  } else {
    console.log("Tasks in the list:");
    todolist.forEach((task, index) => {
      const status = completedTasks.has(task) ? "✓" : " ";
      console.log(`${index + 1}. [${status}] ${task}`);
    });
  }
}

function searchTask(task) {
  if (todolist.includes(task)) {
    console.log(`Task "${task}" found in the list.`);
    return true;
  } else {
    console.log(`Task "${task}" not found in the list.`);
    return false;
  }
}

function markTaskComplete(task) {
  if (todolist.includes(task)) {
    completedTasks.add(task);
    console.log(`Task "${task}" marked as complete.`);
  } else {
    console.log(`Task "${task}" not found in the list.`);
  }
}

function clearAllTasks() {
  todolist.length = 0;
  completedTasks.clear();
  console.log("All tasks cleared from the list.");
}

function editTask(oldTask, newTask) {
  const index = todolist.indexOf(oldTask);
  if (index > -1) {
    todolist[index] = newTask;
    if (completedTasks.has(oldTask)) {
      completedTasks.delete(oldTask);
      completedTasks.add(newTask);
    }
    console.log(`Task "${oldTask}" updated to "${newTask}".`);
  } else {
    console.log(`Task "${oldTask}" not found in the list.`);
  }
}

function getTaskCount() {
  console.log(`Total tasks: ${todolist.length}`);
  console.log(`Completed tasks: ${completedTasks.size}`);
  console.log(`Pending tasks: ${todolist.length - completedTasks.size}`);
  return todolist.length;
}

function getTaskByIndex(index) {
  if (index > 0 && index <= todolist.length) {
    console.log(`Task at index ${index}: ${todolist[index - 1]}`);
    return todolist[index - 1];
  } else {
    console.log(`Invalid index. Please provide a number between 1 and ${todolist.length}.`);
    return null;
  }
}

// Example usage:
console.log("--- Adding Tasks ---");
addTask("Buy groceries");
addTask("Clean the house");
addTask("Do laundry");
addTask("Finish project");

console.log("\n--- Listing All Tasks ---");
listTasks();

console.log("\n--- Getting Task Count ---");
getTaskCount();

console.log("\n--- Searching for a Task ---");
searchTask("Buy groceries");
searchTask("Water plants");

console.log("\n--- Get Task by Index ---");
getTaskByIndex(2);
getTaskByIndex(4);

console.log("\n--- Marking Task as Complete ---");
markTaskComplete("Buy groceries");
markTaskComplete("Do laundry");

console.log("\n--- List After Marking Complete ---");
listTasks();

console.log("\n--- Editing a Task ---");
editTask("Finish project", "Finish presentation");

console.log("\n--- Final List ---");
listTasks();

console.log("\n--- Remove a Task ---");
removeTask("Clean the house");
listTasks();

console.log("\n--- Final Task Count ---");
getTaskCount();    