#!/bin/bash
set -e

PROJECT_DIR=$PWD
CHANNEL_NAME="${FABRIC_CHANNEL_NAME:-${CHANNEL_NAME:-medchannel}}"
CHAINCODE_NAME="${FABRIC_CHAINCODE_NAME:-${CHAINCODE_NAME:-medical}}"
CHAINCODE_VERSION="${CHAINCODE_VERSION:-1.0}"
CHAINCODE_SEQUENCE="${CHAINCODE_SEQUENCE:-1}"
DOMAIN="${FABRIC_DOMAIN:-${DOMAIN:-medchain.id}}"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error(){ echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

CLI_CRYPTO="/etc/hyperledger/fabric/crypto"
CLI_CC="/etc/hyperledger/fabric/chaincode"

ORDERER_CA="${CLI_CRYPTO}/ordererOrganizations/${DOMAIN}/orderers/orderer1.${DOMAIN}/msp/tlscacerts/tlsca.${DOMAIN}-cert.pem"
PEER0_KLINIK_CA="${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/peers/peer0.klinik.${DOMAIN}/tls/ca.crt"
PEER0_AKADEMIK_CA="${CLI_CRYPTO}/peerOrganizations/akademik.${DOMAIN}/peers/peer0.akademik.${DOMAIN}/tls/ca.crt"
PEER0_DOKTER_CA="${CLI_CRYPTO}/peerOrganizations/dokter.${DOMAIN}/peers/peer0.dokter.${DOMAIN}/tls/ca.crt"

# 2-of-3: transaksi sah jika diendorse minimal 2 dari 3 org
CC_POLICY="OutOf(2, 'KlinikMSP.member', 'AkademikMSP.member', 'DokterMSP.member')"

# Helper: cek apakah chaincode sudah committed dengan version+sequence ini
is_committed() {
    local out
    out=$(docker exec \
        -e CORE_PEER_LOCALMSPID=KlinikMSP \
        -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
        -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA} \
        cli peer lifecycle chaincode querycommitted \
        --channelID ${CHANNEL_NAME} \
        --name ${CHAINCODE_NAME} 2>&1 || true)
    echo "${out}" | grep -q "Version: ${CHAINCODE_VERSION}" && \
    echo "${out}" | grep -q "Sequence: ${CHAINCODE_SEQUENCE}"
}

# Helper: install ke satu peer (idempotent)
install_to_peer() {
    local label="$1"; shift
    local output
    output=$(docker exec "$@" \
        cli peer lifecycle chaincode install \
        ${CLI_CC}/${CHAINCODE_NAME}.tar.gz 2>&1) || true
    echo "${output}"
    if echo "${output}" | grep -qi "chaincode already successfully installed"; then
        warn "${label}: sudah terinstall, skip."
    elif echo "${output}" | grep -qiE "Error:|ERRO|cannot|failed"; then
        error "Install ke ${label} gagal."
    else
        log "Install ke ${label} selesai."
    fi
}

# Helper: approve dari satu org (idempotent)
approve_org() {
    local label="$1"; shift
    local output
    output=$(docker exec "$@" \
        cli peer lifecycle chaincode approveformyorg \
        -o orderer1.${DOMAIN}:7050 \
        --ordererTLSHostnameOverride orderer1.${DOMAIN} \
        --channelID ${CHANNEL_NAME} \
        --name ${CHAINCODE_NAME} \
        --version ${CHAINCODE_VERSION} \
        --package-id ${CC_PACKAGE_ID} \
        --sequence ${CHAINCODE_SEQUENCE} \
        --signature-policy "${CC_POLICY}" \
        --tls --cafile ${ORDERER_CA} 2>&1) || true
    echo "${output}"
    if echo "${output}" | grep -qi "attempted to redefine uncommitted sequence"; then
        warn "Approve ${label} sudah pernah dilakukan, skip."
    elif echo "${output}" | grep -qiE "Error:|ERRO|failed"; then
        error "Approve ${label} gagal."
    else
        log "Approve ${label} selesai."
    fi
}

# =====================================================
# STEP 1: PACKAGE
# =====================================================
log "Step 1: Packaging chaincode ${CHAINCODE_NAME}_${CHAINCODE_VERSION}..."
docker exec cli peer lifecycle chaincode package \
    ${CLI_CC}/${CHAINCODE_NAME}.tar.gz \
    --path ${CLI_CC}/${CHAINCODE_NAME} \
    --lang node \
    --label ${CHAINCODE_NAME}_${CHAINCODE_VERSION}
log "Package selesai."

# =====================================================
# STEP 2: INSTALL KE PEER KLINIK
# =====================================================
log "Step 2: Install ke peer Klinik..."
install_to_peer "Klinik" \
    -e CORE_PEER_LOCALMSPID=KlinikMSP \
    -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
    -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
    -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA}

# =====================================================
# STEP 3: INSTALL KE PEER AKADEMIK
# =====================================================
log "Step 3: Install ke peer Akademik..."
install_to_peer "Akademik" \
    -e CORE_PEER_LOCALMSPID=AkademikMSP \
    -e CORE_PEER_ADDRESS=peer0.akademik.${DOMAIN}:9051 \
    -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/akademik.${DOMAIN}/users/Admin@akademik.${DOMAIN}/msp \
    -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_AKADEMIK_CA}

# =====================================================
# STEP 4: INSTALL KE PEER DOKTER
# =====================================================
log "Step 4: Install ke peer Dokter..."
install_to_peer "Dokter" \
    -e CORE_PEER_LOCALMSPID=DokterMSP \
    -e CORE_PEER_ADDRESS=peer0.dokter.${DOMAIN}:10051 \
    -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/dokter.${DOMAIN}/users/Admin@dokter.${DOMAIN}/msp \
    -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_DOKTER_CA}

# =====================================================
# STEP 5: DAPATKAN PACKAGE ID
# =====================================================
log "Step 5: Query Package ID..."
QUERY_RESULT=$(docker exec \
    -e CORE_PEER_LOCALMSPID=KlinikMSP \
    -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
    -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
    -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA} \
    cli peer lifecycle chaincode queryinstalled)
echo "$QUERY_RESULT"

CC_PACKAGE_ID=$(echo "$QUERY_RESULT" | grep "${CHAINCODE_NAME}_${CHAINCODE_VERSION}" | awk '{print $3}' | sed 's/,//')
[ -z "$CC_PACKAGE_ID" ] && error "Package ID tidak ditemukan."
log "Package ID: $CC_PACKAGE_ID"

if is_committed; then
    warn "Chaincode ${CHAINCODE_NAME} v${CHAINCODE_VERSION} seq${CHAINCODE_SEQUENCE} sudah committed, skip approve+commit."
else
    # =====================================================
    # STEP 6: APPROVE DARI KLINIK
    # =====================================================
    log "Step 6: Approve dari KlinikMSP..."
    approve_org "KlinikMSP" \
        -e CORE_PEER_LOCALMSPID=KlinikMSP \
        -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
        -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA}

    # =====================================================
    # STEP 7: APPROVE DARI AKADEMIK
    # =====================================================
    log "Step 7: Approve dari AkademikMSP..."
    approve_org "AkademikMSP" \
        -e CORE_PEER_LOCALMSPID=AkademikMSP \
        -e CORE_PEER_ADDRESS=peer0.akademik.${DOMAIN}:9051 \
        -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/akademik.${DOMAIN}/users/Admin@akademik.${DOMAIN}/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_AKADEMIK_CA}

    # =====================================================
    # STEP 8: APPROVE DARI DOKTER
    # =====================================================
    log "Step 8: Approve dari DokterMSP..."
    approve_org "DokterMSP" \
        -e CORE_PEER_LOCALMSPID=DokterMSP \
        -e CORE_PEER_ADDRESS=peer0.dokter.${DOMAIN}:10051 \
        -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/dokter.${DOMAIN}/users/Admin@dokter.${DOMAIN}/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_DOKTER_CA}

    # =====================================================
    # STEP 9: CEK READINESS
    # =====================================================
    log "Step 9: Cek readiness..."
    READINESS=$(docker exec \
        -e CORE_PEER_LOCALMSPID=KlinikMSP \
        -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
        -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA} \
        cli peer lifecycle chaincode checkcommitreadiness \
        --channelID ${CHANNEL_NAME} \
        --name ${CHAINCODE_NAME} \
        --version ${CHAINCODE_VERSION} \
        --sequence ${CHAINCODE_SEQUENCE} \
        --signature-policy "${CC_POLICY}" \
        --tls --cafile ${ORDERER_CA} \
        --output json 2>&1) || true
    echo "${READINESS}"

    READY=0
    echo "${READINESS}" | grep -Eq '"KlinikMSP"[[:space:]]*:[[:space:]]*true'   && READY=$((READY+1))
    echo "${READINESS}" | grep -Eq '"AkademikMSP"[[:space:]]*:[[:space:]]*true' && READY=$((READY+1))
    echo "${READINESS}" | grep -Eq '"DokterMSP"[[:space:]]*:[[:space:]]*true'   && READY=$((READY+1))
    [ "${READY}" -lt 2 ] && error "Kurang dari 2 org yang approve. Commit dibatalkan."

    # =====================================================
    # STEP 10: COMMIT
    # =====================================================
    log "Step 10: Commit chaincode ke channel..."
    COMMIT=$(docker exec \
        -e CORE_PEER_LOCALMSPID=KlinikMSP \
        -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
        -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA} \
        cli peer lifecycle chaincode commit \
        -o orderer1.${DOMAIN}:7050 \
        --ordererTLSHostnameOverride orderer1.${DOMAIN} \
        --channelID ${CHANNEL_NAME} \
        --name ${CHAINCODE_NAME} \
        --version ${CHAINCODE_VERSION} \
        --sequence ${CHAINCODE_SEQUENCE} \
        --signature-policy "${CC_POLICY}" \
        --tls --cafile ${ORDERER_CA} \
        --peerAddresses peer0.klinik.${DOMAIN}:7051   --tlsRootCertFiles ${PEER0_KLINIK_CA} \
        --peerAddresses peer0.akademik.${DOMAIN}:9051 --tlsRootCertFiles ${PEER0_AKADEMIK_CA} \
        --peerAddresses peer0.dokter.${DOMAIN}:10051  --tlsRootCertFiles ${PEER0_DOKTER_CA} 2>&1) || true
    echo "${COMMIT}"

    if echo "${COMMIT}" | grep -qiE "Error:|ERRO|failed"; then
        is_committed && warn "Commit sudah ada, lanjut." || error "Commit gagal."
    fi
    log "Commit selesai."
fi

# =====================================================
# STEP 11: VERIFIKASI
# =====================================================
log "Step 11: Verifikasi chaincode aktif..."
VERIFY=$(docker exec \
    -e CORE_PEER_LOCALMSPID=KlinikMSP \
    -e CORE_PEER_ADDRESS=peer0.klinik.${DOMAIN}:7051 \
    -e CORE_PEER_MSPCONFIGPATH=${CLI_CRYPTO}/peerOrganizations/klinik.${DOMAIN}/users/Admin@klinik.${DOMAIN}/msp \
    -e CORE_PEER_TLS_ROOTCERT_FILE=${PEER0_KLINIK_CA} \
    cli peer lifecycle chaincode querycommitted \
    --channelID ${CHANNEL_NAME} \
    --name ${CHAINCODE_NAME} 2>&1) || true
echo "${VERIFY}"

echo "${VERIFY}" | grep -q "Version: ${CHAINCODE_VERSION}" && \
echo "${VERIFY}" | grep -q "Sequence: ${CHAINCODE_SEQUENCE}" || \
    error "Chaincode belum ter-commit dengan version/sequence yang diharapkan."
log "Verifikasi berhasil."

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN} Chaincode berhasil di-deploy!${NC}"
echo -e "${GREEN} Nama    : ${CHAINCODE_NAME}${NC}"
echo -e "${GREEN} Channel : ${CHANNEL_NAME}${NC}"
echo -e "${GREEN} Versi   : ${CHAINCODE_VERSION}${NC}"
echo -e "${GREEN} Sequence: ${CHAINCODE_SEQUENCE}${NC}"
echo -e "${GREEN} Policy  : ${CC_POLICY}${NC}"
echo -e "${GREEN}============================================${NC}"
