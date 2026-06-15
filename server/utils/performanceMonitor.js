// Performance monitoring utilities

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,
      slowQueries: 0,
      averageResponseTime: 0,
      responseTimes: []
    };
  }

  recordRequest(duration) {
    this.metrics.requests++;
    this.metrics.responseTimes.push(duration);
    
    // Keep only last 1000 response times
    if (this.metrics.responseTimes.length > 1000) {
      this.metrics.responseTimes.shift();
    }
    
    // Calculate average
    this.metrics.averageResponseTime = 
      this.metrics.responseTimes.reduce((a, b) => a + b, 0) / this.metrics.responseTimes.length;
    
    // Log slow requests (> 1 second)
    if (duration > 1000) {
      this.metrics.slowQueries++;
      console.warn(`⚠️ Slow request detected: ${duration}ms`);
    }
  }

  recordError() {
    this.metrics.errors++;
  }

  getMetrics() {
    return {
      ...this.metrics,
      errorRate: this.metrics.requests > 0 
        ? (this.metrics.errors / this.metrics.requests * 100).toFixed(2) + '%'
        : '0%',
      slowQueryRate: this.metrics.requests > 0
        ? (this.metrics.slowQueries / this.metrics.requests * 100).toFixed(2) + '%'
        : '0%'
    };
  }

  reset() {
    this.metrics = {
      requests: 0,
      errors: 0,
      slowQueries: 0,
      averageResponseTime: 0,
      responseTimes: []
    };
  }
}

const monitor = new PerformanceMonitor();

// Middleware to track performance
const performanceMiddleware = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    monitor.recordRequest(duration);
    
    if (res.statusCode >= 400) {
      monitor.recordError();
    }
  });
  
  next();
};

module.exports = { monitor, performanceMiddleware };