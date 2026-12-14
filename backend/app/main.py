from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.seed_data import seed_database

# Routers
from app.routers import (
    auth_router,
    analyze_router,
    dashboard_router,
    copilot_router,
    attack_chain_router,
    incident_router,
    intel_router,
    reports_router,
    awareness_router,
    admin_router
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables and seed demo data
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    # Shutdown logic if any

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="CyberShield – GenAI: Advanced Cybersecurity Platform integrating Financial Fraud Detection, Technology Threat Analysis, Unified Risk Scoring, and GenAI Copilot.",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def internal_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred"}
    )

# Register routers
app.include_router(auth_router.router, prefix=settings.API_V1_STR)
app.include_router(analyze_router.router, prefix=settings.API_V1_STR)
app.include_router(dashboard_router.router, prefix=settings.API_V1_STR)
app.include_router(copilot_router.router, prefix=settings.API_V1_STR)
app.include_router(attack_chain_router.router, prefix=settings.API_V1_STR)
app.include_router(incident_router.router, prefix=settings.API_V1_STR)
app.include_router(intel_router.router, prefix=settings.API_V1_STR)
app.include_router(reports_router.router, prefix=settings.API_V1_STR)
app.include_router(awareness_router.router, prefix=settings.API_V1_STR)
app.include_router(admin_router.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "OPERATIONAL",
        "philosophy": "DETECT -> ANALYZE -> EXPLAIN -> ASSESS RISK -> PREVENT -> RESPOND",
        "docs_url": "/docs"
    }

@app.get("/api/health")
def health_check():
    db_status = "CONNECTED"
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
    except Exception:
        db_status = "UNAVAILABLE"

    return {
        "status": "HEALTHY" if db_status == "CONNECTED" else "DEGRADED",
        "database": db_status,
        "threat_engine": "ACTIVE",
        "copilot": "READY" if settings.GEMINI_API_KEY else "HEURISTIC_FALLBACK"
    }

@app.get("/health")
def health_alias():
    return health_check()
