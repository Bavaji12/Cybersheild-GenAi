import json
import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app import models
from app.auth import get_current_user_optional

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary")
def get_dashboard_summary(
    current_user: models.User = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    # Total scans
    total_scans = db.query(models.SecurityScan).count()
    malicious_count = db.query(models.SecurityScan).filter(models.SecurityScan.is_malicious == True).count()
    safe_count = total_scans - malicious_count

    # Calculate average scores across categories
    financial_scans = db.query(models.SecurityScan).filter(models.SecurityScan.scan_type.in_(["financial", "upi", "crypto"])).all()
    fin_avg = round(sum(s.risk_score for s in financial_scans) / len(financial_scans), 1) if financial_scans else 0.0

    tech_scans = db.query(models.SecurityScan).filter(models.SecurityScan.scan_type.in_(["url", "tech", "file", "data_leak"])).all()
    tech_avg = round(sum(s.risk_score for s in tech_scans) / len(tech_scans), 1) if tech_scans else 0.0

    phishing_scans = db.query(models.SecurityScan).filter(models.SecurityScan.scan_type.in_(["url", "email", "sms"])).all()
    phishing_avg = round(sum(s.risk_score for s in phishing_scans) / len(phishing_scans), 1) if phishing_scans else 0.0

    overall_avg = round((fin_avg * 0.35 + tech_avg * 0.35 + phishing_avg * 0.30), 1)

    # Risk Distribution Breakdown
    critical_count = db.query(models.SecurityScan).filter(models.SecurityScan.risk_level == "CRITICAL").count()
    high_count = db.query(models.SecurityScan).filter(models.SecurityScan.risk_level == "HIGH").count()
    medium_count = db.query(models.SecurityScan).filter(models.SecurityScan.risk_level == "MEDIUM").count()
    low_safe_count = db.query(models.SecurityScan).filter(models.SecurityScan.risk_level.in_(["LOW", "SAFE"])).count()

    # Recent Alerts (last 6)
    recent_scans = db.query(models.SecurityScan).order_by(models.SecurityScan.created_at.desc()).limit(6).all()
    recent_alerts = []
    for s in recent_scans:
        recent_alerts.append({
            "id": s.id,
            "title": s.threat_category,
            "scan_type": s.scan_type,
            "preview": s.input_preview,
            "score": s.risk_score,
            "level": s.risk_level,
            "created_at": s.created_at.strftime("%b %d, %H:%M")
        })

    # Risk trends over last 7 periods
    risk_trends = []
    today = datetime.datetime.utcnow().date()
    for offset in range(6, -1, -1):
        day = today - datetime.timedelta(days=offset)
        day_scans = db.query(models.SecurityScan).filter(
            models.SecurityScan.created_at >= datetime.datetime.combine(day, datetime.time.min),
            models.SecurityScan.created_at < datetime.datetime.combine(day + datetime.timedelta(days=1), datetime.time.min)
        ).all()
        day_financial = [s.risk_score for s in day_scans if s.scan_type in ["financial", "upi", "crypto"]]
        day_tech = [s.risk_score for s in day_scans if s.scan_type in ["url", "tech", "file", "data_leak"]]
        risk_trends.append({
            "day": day.strftime("%a"),
            "financial": round(sum(day_financial) / len(day_financial), 1) if day_financial else 0.0,
            "technology": round(sum(day_tech) / len(day_tech), 1) if day_tech else 0.0,
            "overall": round(sum(s.risk_score for s in day_scans) / len(day_scans), 1) if day_scans else 0.0
        })

    # Recommendations
    recommendations = [
        {
            "category": "Financial Safety",
            "text": "Never enter your UPI MPIN upon receiving payment collect links. UPI PIN is exclusively for initiating outgoing payments.",
            "priority": "HIGH"
        },
        {
            "category": "Credential Hygiene",
            "text": "Activate app-based Time-based One-Time Passwords (TOTP) or hardware FIDO2 keys for primary net-banking accounts.",
            "priority": "HIGH"
        },
        {
            "category": "Social Engineering",
            "text": "Legitimate banks and government departments do not threaten immediate account suspension over SMS.",
            "priority": "MEDIUM"
        },
        {
            "category": "Device Security",
            "text": "Audit smart IoT devices and ensure default factory administrator passwords have been replaced.",
            "priority": "LOW"
        }
    ]

    return {
        "scores": {
            "overall_risk": overall_avg,
            "financial_risk": fin_avg,
            "technology_risk": tech_avg,
            "identity_risk": 0.0,
            "phishing_risk": phishing_avg
        },
        "stats": {
            "total_scans": total_scans,
            "threats_detected": malicious_count,
            "safe_verified": safe_count,
            "active_incidents": db.query(models.Incident).filter(models.Incident.status != "RESOLVED").count()
        },
        "risk_distribution": {
            "critical": critical_count,
            "high": high_count,
            "medium": medium_count,
            "low_safe": low_safe_count
        },
        "recent_alerts": recent_alerts,
        "risk_trends": risk_trends,
        "recommendations": recommendations
    }
