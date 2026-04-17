const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { testConnections } = require('./config/database');
const fabricService = require('./services/fabricService');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// ==================== Middleware ====================
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// ==================== Routes ====================
const blockchainRoutes = require('./routes/blockchain');
const suratSakitRoutes = require('./routes/suratSakit');

app.use('/api/blockchain', blockchainRoutes);
app.use('/api/surat-sakit', suratSakitRoutes);

// ==================== Health Check ====================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'DipoVerify Backend',
    timestamp: new Date().toISOString(),
    fabric: {
      channel: process.env.FABRIC_CHANNEL_NAME,
      chaincode: process.env.FABRIC_CHAINCODE_NAME,
    },
  });
});

// ==================== Error Handler ====================
app.use((err, req, res, next) => {
  console.error('[Server] Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ==================== Start ====================
async function startServer() {
  // Test database connections
  await testConnections();

  // Start Express server
  app.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(` DipoVerify Backend running on port ${PORT}`);
    console.log(` Health: http://localhost:${PORT}/api/health`);
    console.log(`========================================\n`);
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[Server] Shutting down...');
  await fabricService.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await fabricService.disconnect();
  process.exit(0);
});

startServer().catch(console.error);
