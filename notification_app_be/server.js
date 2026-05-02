const express = require('express');
const evaluationLogger = require('../logging_middleware');

const app = express();
app.use(express.json());

// Apply the evaluation logger middleware globally
app.use(evaluationLogger());

// Simple POST endpoint for notifications
app.post('/notifications', (req, res) => {
  const { type, recipient, message } = req.body;

  if (!type || !recipient || !message) {
    return res.status(400).json({
      error: "Missing required fields: 'type', 'recipient', 'message'."
    });
  }

  // Simulate notification processing logic
  // e.g., route to email service, SMS service, etc. based on type
  
  console.log(`Processing ${type} notification for ${recipient}`);

  res.status(200).json({
    status: "success",
    message: "Notification received and queued for delivery.",
    details: { type, recipient }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Notification App Backend running on port ${PORT}`);
});
