const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Helper to get access token from .env at the root
function getAccessToken() {
  try {
    const envPath = path.join(process.cwd(), '.env');
    const envData = fs.readFileSync(envPath, 'utf8');
    const match = envData.match(/ACCESS_TOKEN=(.*)/);
    return match ? match[1].trim() : null;
  } catch (err) {
    return null;
  }
}

/**
 * Express Middleware to intercept requests and responses
 * and forward logs to the evaluation server.
 */
function evaluationLogger() {
  return function (req, res, next) {
    // Capture the original send to intercept the response body
    const originalSend = res.send;
    let responseBody;

    res.send = function (body) {
      responseBody = body;
      originalSend.apply(res, arguments);
    };

    res.on('finish', async () => {
      // Parse response body if it's a stringified JSON
      let parsedResponse = responseBody;
      try {
        if (typeof responseBody === 'string') {
          parsedResponse = JSON.parse(responseBody);
        }
      } catch (e) {
        // Not a JSON string, leave as is
      }

      const logPayload = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        requestBody: req.body || {},
        responseBody: parsedResponse || {}
      };

      // Add stack, level, package, message
      logPayload.level = res.statusCode >= 400 ? 'error' : 'info';
      logPayload.message = `HTTP ${req.method} ${req.originalUrl} - ${res.statusCode}`;
      logPayload.package = 'middleware'; // Must be one of the allowed values
      logPayload.stack = 'backend'; // Must be 'backend' or 'frontend'

      const token = getAccessToken();
      if (!token) {
        console.error("EvaluationLogger: ACCESS_TOKEN not found. Skipping log forwarding.");
        return;
      }

      try {
        await axios.post('http://20.207.122.201/evaluation-service/logs', logPayload, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } catch (err) {
        console.error("EvaluationLogger: Failed to forward log.", err.message);
      }
    });

    next();
  };
}

module.exports = evaluationLogger;
