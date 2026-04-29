'use strict';

const { Contract } = require('fabric-contract-api');

class MedicalContract extends Contract {
    constructor() {
        super('MedicalContract');
    }

    _validateInput(fields) {
        for (const [nama, nilai] of Object.entries(fields)) {
            if (nilai === undefined || nilai === null) {
                throw new Error(`Field "${nama}" wajib diisi`);
            }

            if (typeof nilai === 'string' && nilai.trim() === '') {
                throw new Error(`Field "${nama}" wajib diisi`);
            }
        }
    }

    _validateHash(hash) {
        const sha256Pattern = /^[a-f0-9]{64}$/i;
        if (!sha256Pattern.test(hash)) {
            throw new Error(
                `Format hash tidak valid. ` +
                `Hash harus berupa SHA-256 (64 karakter hexadecimal). ` +
                `Diterima: "${hash}"`
            );
        }
    }

    _safeTimestampToISOString(timestamp) {
        try {
            if (!timestamp || timestamp.seconds === undefined || timestamp.seconds === null) {
                return null;
            }

            let seconds;

            if (typeof timestamp.seconds === 'object') {
                if (typeof timestamp.seconds.toNumber === 'function') {
                    seconds = timestamp.seconds.toNumber();
                } else if (typeof timestamp.seconds.low === 'number') {
                    seconds = timestamp.seconds.low;
                } else {
                    seconds = Number(timestamp.seconds.toString());
                }
            } else {
                seconds = Number(timestamp.seconds);
            }

            if (!Number.isFinite(seconds)) {
                return null;
            }

            return new Date(seconds * 1000).toISOString();
        } catch (_err) {
            return null;
        }
    }

    _safeParseJSON(valueBuffer) {
        try {
            return JSON.parse(valueBuffer.toString());
        } catch (_err) {
            return valueBuffer.toString();
        }
    }

    // =========================================================
    // InitLedger — inisialisasi ledger saat pertama deploy
    // =========================================================
    async InitLedger(_ctx) {
        console.info('============= MedicalContract: InitLedger ===========');
        console.info('Ledger berhasil diinisialisasi');
    }

    // =========================================================
    // IssueSuratSakit — terbitkan surat sakit baru ke ledger
    // =========================================================
    async IssueSuratSakit(ctx, id, hash, dokterID, klinikID, pasienID, tanggalTerbit) {
        const msp = ctx.clientIdentity.getMSPID();
        if (msp !== 'KlinikMSP') {
            throw new Error('Akses ditolak: hanya KlinikMSP yang boleh menerbitkan surat');
        }

        this._validateInput({ id, hash, dokterID, klinikID, pasienID, tanggalTerbit });
        this._validateHash(hash);

        const exists = await this.SuratSakitExists(ctx, id);
        if (exists) {
            throw new Error(`Surat sakit dengan ID ${id} sudah ada di ledger`);
        }

        const suratSakit = {
            id,
            hash,
            dokterID,
            klinikID,
            pasienID,
            tanggalTerbit,
            status: 'ACTIVE',
            revokeReason: '',
            createdAt: this._safeTimestampToISOString(ctx.stub.getTxTimestamp()),
        };

        await ctx.stub.putState(id, Buffer.from(JSON.stringify(suratSakit)));

        ctx.stub.setEvent(
            'IssueSuratSakit',
            Buffer.from(JSON.stringify({ id, klinikID, status: 'ACTIVE' }))
        );

        console.info(`Surat sakit ${id} berhasil diterbitkan`);
        return JSON.stringify(suratSakit);
    }

    // =========================================================
    // VerifySuratSakit — verifikasi keaslian surat sakit
    // =========================================================
    async VerifySuratSakit(ctx, id, hash) {
        this._validateInput({ id, hash });
        this._validateHash(hash);

        const suratSakit = await this.GetSuratSakit(ctx, id);

        if (suratSakit.status === 'REVOKED') {
            return JSON.stringify({
                valid: false,
                reason: 'REVOKED',
                revokeReason: suratSakit.revokeReason,
                data: suratSakit,
            });
        }

        const hashMatch = suratSakit.hash === hash;

        return JSON.stringify({
            valid: hashMatch,
            reason: hashMatch ? 'VALID' : 'HASH_MISMATCH',
            data: suratSakit,
        });
    }

    // =========================================================
    // RevokeSuratSakit — cabut surat sakit yang sudah terbit
    // =========================================================
    async RevokeSuratSakit(ctx, id, reason) {
        const msp = ctx.clientIdentity.getMSPID();
        if (msp !== 'KlinikMSP') {
            throw new Error('Akses ditolak: hanya KlinikMSP yang boleh mencabut surat.');
        }

        this._validateInput({ id, reason });

        const suratSakit = await this.GetSuratSakit(ctx, id);

        if (suratSakit.status === 'REVOKED') {
            throw new Error(`Surat sakit ${id} sudah dalam status REVOKED`);
        }

        suratSakit.status = 'REVOKED';
        suratSakit.revokeReason = reason;
        suratSakit.revokedAt = this._safeTimestampToISOString(ctx.stub.getTxTimestamp());

        await ctx.stub.putState(id, Buffer.from(JSON.stringify(suratSakit)));

        ctx.stub.setEvent(
            'RevokeSuratSakit',
            Buffer.from(JSON.stringify({ id, reason, status: 'REVOKED' }))
        );

        console.info(`Surat sakit ${id} berhasil dicabut`);
        return JSON.stringify(suratSakit);
    }

    // =========================================================
    // GetSuratSakit — ambil data surat dari ledger
    // =========================================================
    async GetSuratSakit(ctx, id) {
        this._validateInput({ id });

        const suratJSON = await ctx.stub.getState(id);

        if (!suratJSON || suratJSON.length === 0) {
            throw new Error(`Surat sakit dengan ID ${id} tidak ditemukan di ledger`);
        }

        return JSON.parse(suratJSON.toString());
    }

    // =========================================================
    // GetHistoryById — riwayat perubahan surat di ledger
    // =========================================================
    async GetHistoryById(ctx, id) {
        this._validateInput({ id });

        const exists = await this.SuratSakitExists(ctx, id);
        if (!exists) {
            throw new Error(`Surat sakit dengan ID ${id} tidak ditemukan di ledger`);
        }

        const resultsIterator = await ctx.stub.getHistoryForKey(id);
        const results = [];

        try {
            let res = await resultsIterator.next();
            while (!res.done) {
                let parsedData = null;

                if (!res.value.isDelete) {
                    parsedData = this._safeParseJSON(res.value.value);
                }

                results.push({
                    txId: res.value.txId,
                    timestamp: this._safeTimestampToISOString(res.value.timestamp),
                    isDelete: res.value.isDelete,
                    data: parsedData,
                });

                res = await resultsIterator.next();
            }
        } finally {
            await resultsIterator.close();
        }

        return JSON.stringify(results);
    }

    // =========================================================
    // QueryByKlinik — rich query semua surat dari klinik tertentu
    // =========================================================
    async QueryByKlinik(ctx, klinikID) {
        this._validateInput({ klinikID });

        const queryString = JSON.stringify({
            selector: {
                klinikID: { $eq: klinikID },
                createdAt: { $gt: null },
            },
            sort: [{ klinikID: 'asc' }, { createdAt: 'asc' }],
            use_index: ['indexKlinikDoc', 'indexKlinik'],
        });

        const results = JSON.parse(await this._getQueryResultForQueryString(ctx, queryString));
        return JSON.stringify(results.reverse());
    }

    // =========================================================
    // QueryByDokter — rich query semua surat dari dokter tertentu
    // =========================================================
    async QueryByDokter(ctx, dokterID) {
        this._validateInput({ dokterID });

        const queryString = JSON.stringify({
            selector: {
                dokterID: { $eq: dokterID },
                createdAt: { $gt: null },
            },
            sort: [{ dokterID: 'asc' }, { createdAt: 'asc' }],
            use_index: ['indexDokterDoc', 'indexDokter'],
        });

        const results = JSON.parse(await this._getQueryResultForQueryString(ctx, queryString));
        return JSON.stringify(results.reverse());
    }

    // =========================================================
    // SuratSakitExists — cek apakah surat sudah ada di ledger
    // =========================================================
    async SuratSakitExists(ctx, id) {
        this._validateInput({ id });

        const suratJSON = await ctx.stub.getState(id);
        return !!(suratJSON && suratJSON.length > 0);
    }

    // =========================================================
    // _getQueryResultForQueryString — helper untuk rich query
    // =========================================================
    async _getQueryResultForQueryString(ctx, queryString) {
        const resultsIterator = await ctx.stub.getQueryResult(queryString);
        const results = [];

        try {
            let res = await resultsIterator.next();
            while (!res.done) {
                results.push(this._safeParseJSON(res.value.value));
                res = await resultsIterator.next();
            }
        } finally {
            await resultsIterator.close();
        }

        return JSON.stringify(results);
    }
}

module.exports = MedicalContract;
