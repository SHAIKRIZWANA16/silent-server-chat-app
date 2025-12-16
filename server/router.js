// router.js
const express = require('express');
const router = express.Router();

router.get('/api/health', (req, res) => {
  res.json({ response: 'Server is up and running.' });
});

module.exports = router;
