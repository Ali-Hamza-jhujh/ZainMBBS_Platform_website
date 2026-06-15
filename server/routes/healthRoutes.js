const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { monitor } = require('../utils/performanceMonitor');

// Basic health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MedPrep Pakistan API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// Detailed health check
router.get('/health/detailed', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    services: {}
  };

  // Check database connection
  try {
    const dbState = mongoose.connection.readyState;
    health.services.database = {
      status: dbState === 1 ? 'connected' : 'disconnected',
      state: ['disconnected', 'connected', 'connecting', 'disconnecting'][dbState]
    };
  } catch (error) {
    health.services.database = {
      status: 'error',
      error: error.message
    };
    health.status = 'unhealthy';
  }

  // Check memory usage
  const memUsage = process.memoryUsage();
  health.memory = {
    rss: `${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`,
    heapUsed: `${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
    heapTotal: `${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`
  };

  // Performance metrics
  health.performance = monitor.getMetrics();

  res.status(health.status === 'healthy' ? 200 : 503).json(health);
});

// Readiness probe (for Kubernetes/Docker)
router.get('/ready', async (req, res) => {
  try {
    // Check if database is ready
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database not ready'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Service is ready'
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Service not ready',
      error: error.message
    });
  }
});

// Liveness probe (for Kubernetes/Docker)
router.get('/live', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is alive'
  });
});

module.exports = router;