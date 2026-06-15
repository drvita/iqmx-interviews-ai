import os
import json
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.job_profile import JobProfile

@tool
def listar_vacantes_entrevistador(provider: str, provider_user_id: str) -> str:
    """
    Lista las vacantes o perfiles de puestos de trabajo (Job Profiles) registrados para la empresa
    del reclutador/entrevistador actual. Retorna los detalles de cada vacante, su estado (activo/inactivo),
    el enlace público para visualizar la vacante y el enlace general del portal administrativo para editarlas.
    
    Parámetros obligatorios:
      - provider: Canal de comunicación (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro del proveedor.
    """
    frontend_base_url = os.getenv("FRONTEND_BASE_URL", "https://interview.iqissmexico.com").rstrip("/")
    
    with SessionLocal() as db:
        # 1. Get user by identity
        identity = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).options(
            joinedload(UserIdentity.user).joinedload(User.role)
        ).first()
        
        if not identity or not identity.user:
            return json.dumps({"error": "No se encontró ningún reclutador asociado a esta cuenta."})
            
        user = identity.user
        
        # 2. Check if user has Interviewer role
        if not user.role or user.role.name.lower() != "interviewer":
            return json.dumps({"error": "Esta herramienta sólo está disponible para reclutadores o entrevistadores."})
            
        # 3. Query job profiles for the partner
        if not user.partner_id:
            return json.dumps({"error": "El reclutador no está asignado a ninguna empresa (partner_id es nulo)."})
            
        job_profiles = db.query(JobProfile).filter_by(
            partner_id=user.partner_id
        ).order_by(JobProfile.created_at.desc()).all()
        
        if not job_profiles:
            return json.dumps({
                "message": "No se encontraron vacantes registradas para tu empresa.",
                "edit_url": f"{frontend_base_url}/interviewer/profiles"
            })
            
        results = []
        for jp in job_profiles:
            results.append({
                "id": jp.id,
                "title": jp.title,
                "is_active": jp.is_active,
                "short_description": jp.short_description,
                "view_url": f"{frontend_base_url}/job-profile/{jp.uuid}",
                "edit_url": f"{frontend_base_url}/interviewer/profiles"
            })
            
        return json.dumps(results)
