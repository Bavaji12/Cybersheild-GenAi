from app.services.threat_intel import (
    KNOWN_SCAM_TRANSACTION_IDS,
    KNOWN_SCAM_UTRS,
    add_cyber_record,
    query_threat_intelligence,
)


def test_transaction_id_lookup_matches_registered_record_exactly():
    transaction_id = "txn-cybershield-test-58431"
    add_cyber_record(transaction_id, "transaction_id", "Reported fraudulent transaction")
    try:
        result = query_threat_intelligence(transaction_id.upper(), "transaction_id")
        partial_result = query_threat_intelligence(transaction_id[:-1], "transaction_id")

        assert result["is_flagged"] is True
        assert result["threat_label"] == "Reported fraudulent transaction"
        assert result["details"]["match_type"] == "Exact cyber-record match"
        assert partial_result["is_flagged"] is False
    finally:
        KNOWN_SCAM_TRANSACTION_IDS.pop(transaction_id, None)


def test_utr_lookup_matches_registered_record():
    utr = "UTR-CYBERSHIELD-TEST-73195"
    add_cyber_record(utr, "utr", "Reported fraudulent UTR")
    try:
        result = query_threat_intelligence(utr.lower(), "utr")

        assert result["is_flagged"] is True
        assert result["threat_label"] == "Reported fraudulent UTR"
    finally:
        KNOWN_SCAM_UTRS.pop(utr.lower(), None)
