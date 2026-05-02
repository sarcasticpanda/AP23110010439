const axios = require('axios');

// Sample mock notifications used when USE_MOCK=true
const SAMPLE_NOTIFICATIONS = [
  { ID: 'd146095a-ad86-4a34-9e69-3900a14576bc', Type: 'Result', Message: 'mid-sem', Timestamp: '2026-04-22 17:51:30' },
  { ID: 'b283218f-ea5a-4b7c-93a9-1f2f240d64be', Type: 'Placement', Message: 'CSX Corporation hiring', Timestamp: '2026-04-22 17:51:18' },
  { ID: '81589ada-0ad3-4f77-9554-f52fb558e09d', Type: 'Event', Message: 'farewell', Timestamp: '2026-04-22 17:51:06' },
  { ID: '0005513a-142b-4bbc-8678-eefec65e1ede', Type: 'Result', Message: 'mid-sem', Timestamp: '2026-04-22 17:50:54' },
  { ID: 'ea836726-c25e-4f21-a72f-544a6af8a37f', Type: 'Result', Message: 'project-review', Timestamp: '2026-04-22 17:50:42' },
  { ID: '003cb427-8fc6-47f7-bb00-be228f6bed2c', Type: 'Result', Message: 'external', Timestamp: '2026-04-22 17:50:30' },
  { ID: '1cfc5ee-ad37-4894-8946-d707627176a5', Type: 'Event', Message: 'tech-fest', Timestamp: '2026-04-22 17:50:06' },
  { ID: 'cf2885a6-45ac-4ba0-b548-6e99d4c52c8', Type: 'Result', Message: 'project-review', Timestamp: '2026-04-22 17:49:54' },
  { ID: '8a7412bd-6065-4d09-8501-a37f11cc848b', Type: 'Placement', Message: 'Advanced Micro Devices Inc. hiring', Timestamp: '2026-04-22 17:49:42' }
];

/**
 * Priority Inbox Service
 * Fetches notifications and prioritizes them based on importance
 */

// Priority scoring system
const PRIORITY_SCORES = {
  type: {
    'Result': 100,        // Results are high priority
    'Placement': 90,      // Placements are important
    'Event': 70,          // Events are moderate priority
    'default': 50         // Other types have default priority
  },
  keywords: {
    'review': 20,
    'hiring': 25,
    'selected': 30,
    'reject': 15,
    'interview': 25,
    'offer': 40,
    'shortlist': 35,
    'extern': 10
  }
};

/**
 * Calculate priority score for a notification
 * @param {Object} notification - Notification object
 * @returns {number} Priority score
 */
function calculatePriorityScore(notification) {
  let score = 0;

  // Base score from type
  const typeScore = PRIORITY_SCORES.type[notification.Type] || PRIORITY_SCORES.type.default;
  score += typeScore;

  // Bonus points for keywords in message
  const message = (notification.Message || '').toLowerCase();
  for (const [keyword, points] of Object.entries(PRIORITY_SCORES.keywords)) {
    if (message.includes(keyword)) {
      score += points;
    }
  }

  // Time-based bonus: newer notifications get slight boost
  // (notifications from same day get +10)
  const notifDate = new Date(notification.Timestamp).toDateString();
  const today = new Date().toDateString();
  if (notifDate === today) {
    score += 10;
  }

  return score;
}

/**
 * Fetch all notifications from the evaluation service
 * @param {string} accessToken - Bearer token for authentication
 * @returns {Promise<Array>} Array of notifications
 */
async function fetchNotifications(accessToken) {
  try {
    // If mock mode enabled, return sample data without calling external API
    if (process.env.USE_MOCK === 'true') {
      return SAMPLE_NOTIFICATIONS;
    }
    const response = await axios.get(
      'http://20.207.122.201/evaluation-service/notifications',
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data && response.data.notifications) {
      return response.data.notifications;
    }

    return [];
  } catch (error) {
    console.error('Error fetching notifications:', error.message);
    throw error;
  }
}

/**
 * Get top N prioritized notifications
 * @param {string} accessToken - Bearer token for authentication
 * @param {number} limit - Number of top notifications to return (default: 10)
 * @returns {Promise<Array>} Top N notifications sorted by priority
 */
async function getTopNotifications(accessToken, limit = 10) {
  try {
    // Fetch all notifications
    const notifications = await fetchNotifications(accessToken);

    // Add priority score to each notification
    const scoredNotifications = notifications.map((notif) => ({
      ...notif,
      priorityScore: calculatePriorityScore(notif)
    }));

    // Sort by priority score (descending) and then by timestamp (newest first)
    const sortedNotifications = scoredNotifications.sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      // If same priority, newer first
      return new Date(b.Timestamp) - new Date(a.Timestamp);
    });

    // Return top N
    return sortedNotifications.slice(0, limit);
  } catch (error) {
    console.error('Error getting top notifications:', error.message);
    throw error;
  }
}

/**
 * Get priority inbox with formatted output
 * @param {string} accessToken - Bearer token for authentication
 * @param {number} limit - Number of top notifications to return
 * @returns {Promise<Object>} Priority inbox data
 */
async function getPriorityInbox(accessToken, limit = 10) {
  try {
    const topNotifications = await getTopNotifications(accessToken, limit);

    return {
      totalCount: topNotifications.length,
      limit: limit,
      notifications: topNotifications.map((notif, index) => ({
        rank: index + 1,
        id: notif.ID,
        type: notif.Type,
        message: notif.Message,
        timestamp: notif.Timestamp,
        priorityScore: notif.priorityScore.toFixed(2)
      }))
    };
  } catch (error) {
    console.error('Error getting priority inbox:', error.message);
    throw error;
  }
}

module.exports = {
  calculatePriorityScore,
  fetchNotifications,
  getTopNotifications,
  getPriorityInbox
};
