/**
 * Service to interact with the Google Tasks API.
 * Uses the auth scope: https://www.googleapis.com/auth/tasks
 */

export interface GoogleTaskInput {
  title: string;
  description: string;
  dueDate?: string; // Format: YYYY-MM-DD
}

/**
 * Finds or creates a task list titled "Bridgelyn Platform" in the user's Google Tasks.
 */
async function getOrCreateBridgelynTaskList(accessToken: string): Promise<string> {
  const cachedListId = localStorage.getItem('bridgelyn_google_task_list_id');
  if (cachedListId) {
    try {
      // Fast check if list exists
      const testRes = await fetch(`https://tasks.googleapis.com/tasks/v1/users/@me/lists/${cachedListId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json'
        }
      });
      if (testRes.ok) {
        return cachedListId;
      }
    } catch {
      // If error, clear cache and proceed to fetch list
      localStorage.removeItem('bridgelyn_google_task_list_id');
    }
  }

  // 1. Fetch all task lists
  const response = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to fetch Google Task Lists: ${errText}`);
  }

  const data = await response.json();
  const lists = data.items || [];

  // 2. Search for "Bridgelyn Platform"
  const bridgelynList = lists.find((l: any) => l.title === 'Bridgelyn Platform');
  if (bridgelynList) {
    localStorage.setItem('bridgelyn_google_task_list_id', bridgelynList.id);
    return bridgelynList.id;
  }

  // 3. Create the list if not found
  const createResponse = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      title: 'Bridgelyn Platform'
    })
  });

  if (!createResponse.ok) {
    const errText = await createResponse.text();
    throw new Error(`Failed to create @Bridgelyn Platform task list: ${errText}`);
  }

  const newList = await createResponse.json();
  localStorage.setItem('bridgelyn_google_task_list_id', newList.id);
  return newList.id;
}

/**
 * Syncs a task to Google Tasks.
 * Returns the Google Task ID.
 */
export async function syncTaskToGoogle(accessToken: string, task: GoogleTaskInput): Promise<string> {
  if (!accessToken) {
    throw new Error("Invalid or missing Google Tasks access token.");
  }

  const taskListId = await getOrCreateBridgelynTaskList(accessToken);

  // Format the due date safely to RFC3339
  let formattedDue: string | undefined = undefined;
  if (task.dueDate) {
    try {
      // Ensure time matches 00:00:00Z for Google Tasks API expectation
      const cleanDate = task.dueDate.trim(); // "YYYY-MM-DD"
      formattedDue = new Date(cleanDate + "T00:00:00.000Z").toISOString();
    } catch (e) {
      console.warn("Invalid task dueDate for Google formatting:", task.dueDate, e);
    }
  }

  const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${taskListId}/tasks`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      title: task.title,
      notes: task.description,
      due: formattedDue
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Tasks write sync failure: ${errText}`);
  }

  const result = await response.json();
  return result.id;
}
