const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { monitor } = require('../utils/performanceMonitor');

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MedPrep Pakistan API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

router.get('/health/detailed', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    services: {}
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    health.services.database = {
      status: 'connected',
      provider: 'postgresql'
    };
  } catch (error) {
    health.services.database = {
      status: 'error',
      error: error.message
    };
    health.status = 'unhealthy';
  }

  const memUsage = process.memoryUsage();
  health.memory = {
    rss: `${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`,
    heapUsed: `${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
    heapTotal: `${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`
  };

  health.performance = monitor.getMetrics();

  res.status(health.status === 'healthy' ? 200 : 503).json(health);
});

router.get('/ready', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      message: 'Service is ready'
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Database not ready',
      error: error.message
    });
  }
});

router.get('/live', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is alive'
  });
});

module.exports = router;
