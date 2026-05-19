const grpc = require('@grpc/grpc-js');
const { connect, signers, hash } = require('@hyperledger/fabric-gateway');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DOMAIN = process.env.FABRIC_DOMAIN;
const CRYPTO_PATH = path.resolve(__dirname, '..', process.env.FABRIC_CRYPTO_PATH);

function deadlineFromEnv(name, fallbackMs) {
  const value = Number(process.env[name]);
  const timeoutMs = Number.isFinite(value) && value > 0 ? value : fallbackMs;
  return Date.now() + timeoutMs;
}

function getOrgConfig(org = 'klinik') {
  const configs = {
    klinik: {
      mspId: process.env.FABRIC_MSP_ID_KLINIK,
      peerEndpoint: process.env.FABRIC_PEER_ENDPOINT_KLINIK,
      orgDomain: `klinik.${DOMAIN}`,
    },
    akademik: {
      mspId: process.env.FABRIC_MSP_ID_AKADEMIK,
      peerEndpoint: process.env.FABRIC_PEER_ENDPOINT_AKADEMIK,
      orgDomain: `akademik.${DOMAIN}`,
    },
    dokter: {
      mspId: process.env.FABRIC_MSP_ID_DOKTER,
      peerEndpoint: process.env.FABRIC_PEER_ENDPOINT_DOKTER,
      orgDomain: `dokter.${DOMAIN}`,
    },
  };

  const config = configs[org];
  if (!config) {
    throw new Error(`Org Fabric tidak dikenali: ${org}`);
  }

  return config;
}

/**
 * Membuat koneksi Fabric Gateway untuk organisasi tertentu.
 *
 * @param {string} org - 'klinik' | 'akademik' | 'dokter'
 * @returns {Promise<{gateway, contract, grpcClient}>}
 */
async function connectToFabric(org = 'klinik') {
  const { mspId, peerEndpoint, orgDomain } = getOrgConfig(org);
  const peerName = `peer0.${orgDomain}`;

  // 1. Load TLS Certificate
  const tlsCertPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations',
    orgDomain,
    'peers',
    peerName,
    'tls',
    'ca.crt'
  );
  const tlsCert = fs.readFileSync(tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsCert);

  // 2. Create gRPC Connection
  const grpcClient = new grpc.Client(peerEndpoint, tlsCredentials, {
    'grpc.ssl_target_name_override': peerName,
    'grpc.default_authority': peerName,
  });

  // 3. Load User Identity (Admin)
  const certPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations',
    orgDomain,
    'users',
    `Admin@${orgDomain}`,
    'msp',
    'signcerts'
  );
  const certFiles = fs.readdirSync(certPath).filter((f) => f.endsWith('.pem'));
  if (certFiles.length === 0) {
    throw new Error(`Tidak ada certificate di ${certPath}`);
  }
  const certificate = fs.readFileSync(path.join(certPath, certFiles[0]));

  // 4. Load Private Key
  const keyPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations',
    orgDomain,
    'users',
    `Admin@${orgDomain}`,
    'msp',
    'keystore'
  );
  const keyFiles = fs.readdirSync(keyPath).filter((f) => f.endsWith('_sk'));
  if (keyFiles.length === 0) {
    throw new Error(`Tidak ada private key di ${keyPath}`);
  }
  const privateKeyPem = fs.readFileSync(path.join(keyPath, keyFiles[0]));
  const privateKey = crypto.createPrivateKey(privateKeyPem);

  // 5. Create Identity & Signer
  const identity = { mspId, credentials: certificate };
  const signer = signers.newPrivateKeySigner(privateKey);

  // 6. Connect Gateway
  const gateway = connect({
    client: grpcClient,
    identity,
    signer,
    hash: hash.sha256,
    evaluateOptions: () => ({ deadline: deadlineFromEnv('FABRIC_EVALUATE_TIMEOUT_MS', 5000) }),
    endorseOptions: () => ({ deadline: deadlineFromEnv('FABRIC_ENDORSE_TIMEOUT_MS', 15000) }),
    submitOptions: () => ({ deadline: deadlineFromEnv('FABRIC_SUBMIT_TIMEOUT_MS', 30000) }),
    commitStatusOptions: () => ({ deadline: deadlineFromEnv('FABRIC_COMMIT_STATUS_TIMEOUT_MS', 60000) }),
  });

  // 7. Get Contract
  const network = gateway.getNetwork(process.env.FABRIC_CHANNEL_NAME);
  const contract = network.getContract(process.env.FABRIC_CHAINCODE_NAME);

  console.log(`[Fabric] Connected as ${mspId} via ${peerEndpoint}`);

  return { gateway, contract, grpcClient };
}

module.exports = { connectToFabric };
