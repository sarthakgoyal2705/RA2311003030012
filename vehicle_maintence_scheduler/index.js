const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Helper to get access token from .env at the root
function getAccessToken() {
  try {
    const envPath = path.join(process.cwd(), '..', '.env');
    const envData = fs.readFileSync(envPath, 'utf8');
    const match = envData.match(/ACCESS_TOKEN=(.*)/);
    return match ? match[1].trim() : null;
  } catch (err) {
    try {
      const envPath = path.join(process.cwd(), '.env');
      const envData = fs.readFileSync(envPath, 'utf8');
      const match = envData.match(/ACCESS_TOKEN=(.*)/);
      return match ? match[1].trim() : null;
    } catch(e) {
      return null;
    }
  }
}

// 0/1 Knapsack algorithm implementation
function maximizeImpact(capacity, tasks) {
  const n = tasks.length;
  // Initialize a 2D DP array with 0s
  const dp = Array(n + 1).fill().map(() => Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const task = tasks[i - 1];
    // Allow for keys like duration/time and impact/score
    const weight = task.Duration || task.duration || task.time || task.weight || 0;
    const value = task.Impact || task.impact || task.score || task.value || 0;

    for (let w = 0; w <= capacity; w++) {
      if (weight <= w) {
        dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - weight] + value);
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  // Backtrack to find the selected tasks
  let res = dp[n][capacity];
  let w = capacity;
  const selectedTasks = [];

  for (let i = n; i > 0 && res > 0; i--) {
    if (res === dp[i - 1][w]) {
      continue;
    } else {
      const task = tasks[i - 1];
      selectedTasks.push(task);
      const weight = task.Duration || task.duration || task.time || task.weight || 0;
      const value = task.Impact || task.impact || task.score || task.value || 0;
      res -= value;
      w -= weight;
    }
  }

  return {
    maxImpact: dp[n][capacity],
    selectedTasks: selectedTasks.reverse()
  };
}

async function runScheduler() {
  const token = getAccessToken();
  if (!token) {
    console.error("No access token found. Please run the auth script first.");
    return;
  }

  try {
    // Fetch depots
    const depotsResponse = await axios.get('http://20.207.122.201/evaluation-service/depots', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    // Fetch tasks (Note: the API returns tasks under the /vehicles endpoint based on actual payload)
    const tasksResponse = await axios.get('http://20.207.122.201/evaluation-service/vehicles', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const depots = depotsResponse.data.depots || depotsResponse.data || [];
    const tasks = tasksResponse.data.vehicles || tasksResponse.data.tasks || tasksResponse.data || [];
    
    if (!Array.isArray(depots) || !Array.isArray(tasks)) {
      console.error("Unexpected data format from endpoints.");
      return;
    }

    const optimalSchedule = [];

    // Solve for each depot independently using the global task pool
    for (const depot of depots) {
      const capacity = depot.MechanicHours || depot.mechanicHours || depot.capacity || 0;
      
      console.log(`Processing Depot: ${depot.ID || depot.depotId || 'Unknown'} (Capacity: ${capacity})`);
      const result = maximizeImpact(capacity, tasks);
      console.log(` -> Max Impact: ${result.maxImpact}`);
      console.log(` -> Selected Tasks:`, result.selectedTasks.map(t => t.TaskID || t.taskId || t.id));
      
      optimalSchedule.push({
        depotId: depot.ID || depot.depotId,
        maxImpact: result.maxImpact,
        selectedTasks: result.selectedTasks
      });
    }

    console.log("\n=== Final Optimal Schedule ===");
    console.log(JSON.stringify(optimalSchedule, null, 2));

  } catch (error) {
    console.error("Failed to fetch or process depots/tasks:");
    if (error.response) {
      console.error(error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

runScheduler();
