const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

class Logger {
  constructor() {
    this.errorLogPath = path.join(logsDir, 'error.log');
    this.combinedLogPath = path.join(logsDir, 'combined.log');
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta) : '';
    return `[${timestamp}] [${level}] ${message} ${metaStr}\n`;
  }

  log(level, message, meta = {}) {
    const formattedMessage = this.formatMessage(level, message, meta);
    
    // Write to combined log
    fs.appendFileSync(this.combinedLogPath, formattedMessage);
    
    // Write errors to error log
    if (level === 'ERROR') {
      fs.appendFileSync(this.errorLogPath, formattedMessage);
    }
    
    // Console output in development
    if (process.env.NODE_ENV !== 'production') {
      console.log(formattedMessage.trim());
    }
  }

  info(message, meta) {
    this.log('INFO', message, meta);
  }

  error(message, meta) {
    this.log('ERROR', message, meta);
  }

  warn(message, meta) {
    this.log('WARN', message, meta);
  }

  debug(message, meta) {
    if (process.env.NODE_ENV === 'development') {
      this.log('DEBUG', message, meta);
    }
  }
}

module.exports = new Logger();