const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DOMAIN = process.env.FABRIC_DOMAIN;         // example.com
const CRYPTO_PATH = path.resolve(__dirname, '..', process.env.FABRIC_CRYPTO_PATH);

/**
 * Membuat koneksi Fabric Gateway untuk organisasi tertentu.
 * 
 * @param {string} org - 'klinik' atau 'akademik'
 * @returns {Promise<{gateway, contract}>}
 */
async function connectToFabric(org = 'klinik') {
  const mspId = org === 'klinik'
    ? process.env.FABRIC_MSP_ID_KLINIK    // KlinikMSP
    : process.env.FABRIC_MSP_ID_AKADEMIK; // AkademikMSP

  const peerEndpoint = org === 'klinik'
    ? process.env.FABRIC_PEER_ENDPOINT_KLINIK    // localhost:7051
    : process.env.FABRIC_PEER_ENDPOINT_AKADEMIK; // localhost:9051

  const orgDomain = `${org}.${DOMAIN}`;   // klinik.example.com
  const peerName = `peer0.${orgDomain}`;  // peer0.klinik.example.com

  // ======== 1. Load TLS Certificate (untuk grpc connection) ========
  const tlsCertPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations', orgDomain,
    'peers', peerName,
    'tls', 'ca.crt'
  );
  const tlsCert = fs.readFileSync(tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsCert);

  // ======== 2. Create gRPC Connection ========
  const grpcClient = new grpc.Client(peerEndpoint, tlsCredentials, {
    'grpc.ssl_target_name_override': peerName,
  });

  // ======== 3. Load User Identity (Admin) ========
  const certPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations', orgDomain,
    'users', `Admin@${orgDomain}`,
    'msp', 'signcerts'
  );
  // Ambil file .pem pertama di folder signcerts
  const certFiles = fs.readdirSync(certPath).filter(f => f.endsWith('.pem'));
  if (certFiles.length === 0) {
    throw new Error(`Tidak ada certificate di ${certPath}`);
  }
  const certificate = fs.readFileSync(path.join(certPath, certFiles[0]));

  // ======== 4. Load Private Key ========
  const keyPath = path.join(
    CRYPTO_PATH,
    'peerOrganizations', orgDomain,
    'users', `Admin@${orgDomain}`,
    'msp', 'keystore'
  );
  const keyFiles = fs.readdirSync(keyPath).filter(f => f.endsWith('_sk'));
  if (keyFiles.length === 0) {
    throw new Error(`Tidak ada private key di ${keyPath}`);
  }
  const privateKeyPem = fs.readFileSync(path.join(keyPath, keyFiles[0]));
  const privateKey = crypto.createPrivateKey(privateKeyPem);

  // ======== 5. Create Identity & Signer ========
  const identity = { mspId, credentials: certificate };
  const signer = signers.newPrivateKeySigner(privateKey);

  // ======== 6. Connect Gateway ========
  const gateway = connect({
    client: grpcClient,
    identity,
    signer,
    evaluateOptions: () => ({ deadline: Date.now() + 5000 }),  // 5s timeout
    endorseOptions: () => ({ deadline: Date.now() + 15000 }),  // 15s timeout
    submitOptions: () => ({ deadline: Date.now() + 5000 }),
    commitStatusOptions: () => ({ deadline: Date.now() + 60000 }),
  });

  // ======== 7. Get Contract ========
  const network = gateway.getNetwork(process.env.FABRIC_CHANNEL_NAME);
  const contract = network.getContract(process.env.FABRIC_CHAINCODE_NAME);

  console.log(`[Fabric] Connected as ${mspId} via ${peerEndpoint}`);

  return { gateway, contract, grpcClient };
}

module.exports = { connectToFabric };
