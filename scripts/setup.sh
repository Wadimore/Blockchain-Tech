#!/bin/bash
# =================================================================
# setup.sh — Generate artefak & setup channel medchannel
# Jalankan sekali saat pertama kali setup jaringan
# Usage: chmod +x scripts/setup.sh && ./scripts/setup.sh
# =================================================================

set -e  # stop jika ada error

PROJECT_DIR=$PWD
CHANNEL_NAME="medchannel"
DOMAIN="medchain.id"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()   { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# -----------------------------------------------------------------
# 0. CEK BINARY
# -----------------------------------------------------------------
log "Memeriksa binary Fabric..."
export PATH=$PATH:$HOME/fabric-tools/fabric-samples/bin
export FABRIC_CFG_PATH=$PWD
for bin in cryptogen configtxgen peer; do
  command -v $bin >/dev/null 2>&1 || error "Binary '$bin' tidak ditemukan. Jalankan: curl -sSL https://bit.ly/2ysbOFE | bash -s -- 2.5.0 1.5.7"
done
log "Semua binary tersedia."

# -----------------------------------------------------------------
# 1. MATIKAN CONTAINER LAMA
# -----------------------------------------------------------------
log "Mematikan container lama (jika berjalan)..."
if docker compose version &>/dev/null; then
  COMPOSE_CMD="docker compose"
elif docker-compose version &>/dev/null; then
  COMPOSE_CMD="docker-compose"
else
  error "Docker Compose tidak ditemukan. Install dengan: sudo apt install docker-compose-plugin"
fi
$COMPOSE_CMD down -v 2>/dev/null || true
docker rm -f $(docker ps -aq --filter "name=dev-*") 2>/dev/null || true
log "Container lama sudah dimatikan."

# -----------------------------------------------------------------
# 2. BERSIHKAN ARTEFAK LAMA
# -----------------------------------------------------------------
log "Membersihkan artefak lama..."
rm -rf organizations channel-artifacts
# data/couchdb dimiliki user couchdb container — hapus via docker agar tidak butuh sudo
docker run --rm -v "$PWD/data:/data" alpine sh -c "rm -rf /data/*" 2>/dev/null || rm -rf data 2>/dev/null || true
mkdir -p channel-artifacts \
  data/couchdb/klinik-peer0 data/couchdb/klinik-peer1 \
  data/couchdb/akademik data/couchdb/akademik-peer1 \
  data/couchdb/dokter-peer0 data/couchdb/dokter-peer1

# -----------------------------------------------------------------
# 3. GENERATE CRYPTO MATERIAL
# -----------------------------------------------------------------
log "Generating crypto material..."
cryptogen generate --config=./crypto-config.yaml --output=organizations
log "Crypto material berhasil dibuat di ./organizations/"

# -----------------------------------------------------------------
# FIX: COPY SIGNCERTS KE ADMINCERTS
# Wajib untuk Fabric 2.x — peer, org, user, dan orderer MSP
# -----------------------------------------------------------------
log "Menyalin signcerts ke admincerts untuk semua org..."

for ORG in klinik akademik dokter; do
  DOMAIN_ORG="${ORG}.${DOMAIN}"
  ADMIN_CERT_SRC=$(ls organizations/peerOrganizations/${DOMAIN_ORG}/users/Admin@${DOMAIN_ORG}/msp/signcerts/*.pem 2>/dev/null | head -1)
  [ -z "$ADMIN_CERT_SRC" ] && error "Tidak ada signcert untuk Admin@${DOMAIN_ORG}"

  # 1. org-level MSP
  mkdir -p "organizations/peerOrganizations/${DOMAIN_ORG}/msp/admincerts"
  cp "$ADMIN_CERT_SRC" "organizations/peerOrganizations/${DOMAIN_ORG}/msp/admincerts/"

  # 2. peer-level MSP (kritis — ini penyebab "creator is malformed")
  for PEER_MSP in organizations/peerOrganizations/${DOMAIN_ORG}/peers/*/msp; do
    mkdir -p "${PEER_MSP}/admincerts"
    cp "$ADMIN_CERT_SRC" "${PEER_MSP}/admincerts/"
    log "  Peer MSP admincerts: ${PEER_MSP}/admincerts/"
  done

  # 3. user-level MSP
  for USER_MSP in organizations/peerOrganizations/${DOMAIN_ORG}/users/*/msp; do
    mkdir -p "${USER_MSP}/admincerts"
    cp "$ADMIN_CERT_SRC" "${USER_MSP}/admincerts/"
  done
  log "  Org ${DOMAIN_ORG} admincerts selesai."
done

# Orderer org
ORDERER_ADMIN_SRC=$(ls organizations/ordererOrganizations/${DOMAIN}/users/Admin@${DOMAIN}/msp/signcerts/*.pem 2>/dev/null | head -1)
[ -z "$ORDERER_ADMIN_SRC" ] && error "Tidak ada signcert untuk Admin@${DOMAIN}"
mkdir -p "organizations/ordererOrganizations/${DOMAIN}/msp/admincerts"
cp "$ORDERER_ADMIN_SRC" "organizations/ordererOrganizations/${DOMAIN}/msp/admincerts/"
for ORDERER_MSP in organizations/ordererOrganizations/${DOMAIN}/orderers/*/msp; do
  mkdir -p "${ORDERER_MSP}/admincerts"
  cp "$ORDERER_ADMIN_SRC" "${ORDERER_MSP}/admincerts/"
done
for ORDERER_USER_MSP in organizations/ordererOrganizations/${DOMAIN}/users/*/msp; do
  mkdir -p "${ORDERER_USER_MSP}/admincerts"
  cp "$ORDERER_ADMIN_SRC" "${ORDERER_USER_MSP}/admincerts/"
done
log "Admincerts selesai disalin ke semua MSP (org, peer, user, orderer)."

# -----------------------------------------------------------------
# 4. GENERATE GENESIS BLOCK
# -----------------------------------------------------------------
log "Generating genesis block..."
configtxgen \
  -profile ThreeOrgsOrdererGenesis \
  -channelID system-channel \
  -outputBlock ./channel-artifacts/orderer.genesis.block
log "Genesis block: ./channel-artifacts/orderer.genesis.block"

# -----------------------------------------------------------------
# 5. GENERATE CHANNEL TRANSACTION
# -----------------------------------------------------------------
log "Generating channel transaction untuk '$CHANNEL_NAME'..."
configtxgen \
  -profile ThreeOrgsChannel \
  -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME}.tx \
  -channelID $CHANNEL_NAME
log "Channel tx: ./channel-artifacts/${CHANNEL_NAME}.tx"

# -----------------------------------------------------------------
# 6. GENERATE ANCHOR PEER UPDATE — KLINIK
# -----------------------------------------------------------------
log "Generating anchor peer update — KlinikMSP..."
configtxgen \
  -profile ThreeOrgsChannel \
  -outputAnchorPeersUpdate ./channel-artifacts/KlinikMSPanchors.tx \
  -channelID $CHANNEL_NAME \
  -asOrg KlinikMSP
log "Anchor peer Klinik: ./channel-artifacts/KlinikMSPanchors.tx"

# -----------------------------------------------------------------
# 7. GENERATE ANCHOR PEER UPDATE — AKADEMIK
# -----------------------------------------------------------------
log "Generating anchor peer update — AkademikMSP..."
configtxgen \
  -profile ThreeOrgsChannel \
  -outputAnchorPeersUpdate ./channel-artifacts/AkademikMSPanchors.tx \
  -channelID $CHANNEL_NAME \
  -asOrg AkademikMSP
log "Anchor peer Akademik: ./channel-artifacts/AkademikMSPanchors.tx"

# -----------------------------------------------------------------
# 7b. GENERATE ANCHOR PEER UPDATE — DOKTER
# -----------------------------------------------------------------
log "Generating anchor peer update — DokterMSP..."
configtxgen \
  -profile ThreeOrgsChannel \
  -outputAnchorPeersUpdate ./channel-artifacts/DokterMSPanchors.tx \
  -channelID $CHANNEL_NAME \
  -asOrg DokterMSP
log "Anchor peer Dokter: ./channel-artifacts/DokterMSPanchors.tx"

# -----------------------------------------------------------------
# 8. START DOCKER (setelah semua artefak siap)
# -----------------------------------------------------------------
log "Menjalankan docker compose..."
log "Menggunakan: $COMPOSE_CMD"
$COMPOSE_CMD up -d

# -----------------------------------------------------------------
# 9. TUNGGU CONTAINER HEALTHY
# CLI tidak punya healthcheck, jadi expected healthy = 5
# -----------------------------------------------------------------
log "Menunggu semua container healthy..."
# Jalankan ulang untuk start container yang tertunda (peers menunggu couchdb)
$COMPOSE_CMD up -d 2>/dev/null || true
MAX_WAIT=300
ELAPSED=0
INTERVAL=10
EXPECTED=15  # 3 orderers + 6 peers + 6 couchdb (ca/cli/prometheus/grafana tidak punya healthcheck)

while [ $ELAPSED -lt $MAX_WAIT ]; do
  HEALTHY=$(docker ps --filter "health=healthy" --format "{{.Names}}" | wc -l)
  log "  Healthy: $HEALTHY / $EXPECTED"
  if [ "$HEALTHY" -ge "$EXPECTED" ]; then
    log "Semua container healthy!"
    break
  fi
  sleep $INTERVAL
  ELAPSED=$((ELAPSED + INTERVAL))
done

if [ "$HEALTHY" -lt "$EXPECTED" ]; then
  warn "Tidak semua container healthy setelah ${MAX_WAIT}s. Melanjutkan..."
  docker ps
fi

# Pastikan CLI container sudah running
$COMPOSE_CMD up -d cli 2>/dev/null || true
log "Menunggu CLI container running..."
CLI_WAIT=0
until docker ps --filter "name=^cli$" --filter "status=running" --format "{{.Names}}" | grep -q "cli"; do
  sleep 3
  CLI_WAIT=$((CLI_WAIT + 3))
  [ $CLI_WAIT -ge 60 ] && error "CLI container tidak berjalan setelah 60s"
done
log "CLI container siap."

# -----------------------------------------------------------------
# 10. BUAT CHANNEL (via CLI container)
# -----------------------------------------------------------------
log "Membuat channel '$CHANNEL_NAME' via CLI container..."

CLI_CRYPTO="/etc/hyperledger/fabric/crypto"
CLI_ARTIFACTS="/etc/hyperledger/fabric/channel-artifacts"
ORDERER_CA_CLI="${CLI_CRYPTO}/ordererOrganizations/${DOMAIN}/orderers/orderer1.${DOMAIN}/msp/tlscacerts/tlsca.${DOMAIN}-cert.pem"
PEER0_KLINIK_CA_CLI="${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/peers/peer0.klinik.${DOMAIN}/tls/ca.crt"
PEER0_AKADEMIK_CA_CLI="${CLI_CRYPTO}/peerOrganizations/akademik.${DOMAIN}/peers/peer0.akademik.${DOMAIN}/tls/ca.crt"
PEER0_DOKTER_CA_CLI="${CLI_CRYPTO}/peerOrganizations/dokter.${DOMAIN}/peers/peer0.dokter.${DOMAIN}/tls/ca.crt"

docker exec cli peer channel create \
  -o orderer1.${DOMAIN}:7050 \
  --ordererTLSHostnameOverride orderer1.${DOMAIN} \
  -c $CHANNEL_NAME \
  -f ${CLI_ARTIFACTS}/${CHANNEL_NAME}.tx \
  --outputBlock ${CLI_ARTIFACTS}/${CHANNEL_NAME}.block \
  --tls --cafile $ORDERER_CA_CLI
log "Channel '$CHANNEL_NAME' berhasil dibuat."

# -----------------------------------------------------------------
# 11. JOIN PEER KLINIK
# -----------------------------------------------------------------
log "Menggabungkan peer0.klinik ke channel..."
docker exec cli peer channel join -b ${CLI_ARTIFACTS}/${CHANNEL_NAME}.block
log "peer0.klinik bergabung ke channel."

# -----------------------------------------------------------------
# 12. JOIN PEER AKADEMIK
# -----------------------------------------------------------------
log "Menggabungkan peer0.akademik ke channel..."
docker exec \
  -e CORE_PEER_LOCALMSPID=AkademikMSP \
  -e CORE_PEER_ADDRESS=peer0.akademik.${DOMAIN}:9051 \
  -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/akademik.${DOMAIN}/users/Admin@akademik.${DOMAIN}/msp \
  -e CORE_PEER_TLS_ROOTCERT_FILE=$PEER0_AKADEMIK_CA_CLI \
  cli peer channel join -b ${CLI_ARTIFACTS}/${CHANNEL_NAME}.block
log "peer0.akademik bergabung ke channel."

# -----------------------------------------------------------------
# 12b. JOIN PEER DOKTER
# -----------------------------------------------------------------
log "Menggabungkan peer0.dokter ke channel..."
docker exec \
  -e CORE_PEER_LOCALMSPID=DokterMSP \
  -e CORE_PEER_ADDRESS=peer0.dokter.${DOMAIN}:10051 \
  -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/dokter.${DOMAIN}/users/Admin@dokter.${DOMAIN}/msp \
  -e CORE_PEER_TLS_ROOTCERT_FILE=$PEER0_DOKTER_CA_CLI \
  cli peer channel join -b ${CLI_ARTIFACTS}/${CHANNEL_NAME}.block
log "peer0.dokter bergabung ke channel."

# -----------------------------------------------------------------
# 13. UPDATE ANCHOR PEERS
# -----------------------------------------------------------------
log "Mengupdate anchor peer Klinik..."
docker exec cli peer channel update \
  -o orderer1.${DOMAIN}:7050 \
  --ordererTLSHostnameOverride orderer1.${DOMAIN} \
  -c $CHANNEL_NAME \
  -f ${CLI_ARTIFACTS}/KlinikMSPanchors.tx \
  --tls --cafile $ORDERER_CA_CLI

log "Mengupdate anchor peer Akademik..."
docker exec \
  -e CORE_PEER_LOCALMSPID=AkademikMSP \
  -e CORE_PEER_ADDRESS=peer0.akademik.${DOMAIN}:9051 \
  -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/akademik.${DOMAIN}/users/Admin@akademik.${DOMAIN}/msp \
  -e CORE_PEER_TLS_ROOTCERT_FILE=$PEER0_AKADEMIK_CA_CLI \
  cli peer channel update \
  -o orderer1.${DOMAIN}:7050 \
  --ordererTLSHostnameOverride orderer1.${DOMAIN} \
  -c $CHANNEL_NAME \
  -f ${CLI_ARTIFACTS}/AkademikMSPanchors.tx \
  --tls --cafile $ORDERER_CA_CLI

log "Mengupdate anchor peer Dokter..."
docker exec \
  -e CORE_PEER_LOCALMSPID=DokterMSP \
  -e CORE_PEER_ADDRESS=peer0.dokter.${DOMAIN}:10051 \
  -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/dokter.${DOMAIN}/users/Admin@dokter.${DOMAIN}/msp \
  -e CORE_PEER_TLS_ROOTCERT_FILE=$PEER0_DOKTER_CA_CLI \
  cli peer channel update \
  -o orderer1.${DOMAIN}:7050 \
  --ordererTLSHostnameOverride orderer1.${DOMAIN} \
  -c $CHANNEL_NAME \
  -f ${CLI_ARTIFACTS}/DokterMSPanchors.tx \
  --tls --cafile $ORDERER_CA_CLI

# -----------------------------------------------------------------
# 14. VERIFIKASI AKHIR
# -----------------------------------------------------------------
log "Verifikasi channel..."
docker exec cli peer channel list

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN} Setup selesai! Jaringan siap digunakan.${NC}"
echo -e "${GREEN} Channel: $CHANNEL_NAME${NC}"
echo -e "${GREEN} Langkah selanjutnya: deploy chaincode${NC}"
echo -e "${GREEN}============================================${NC}"
