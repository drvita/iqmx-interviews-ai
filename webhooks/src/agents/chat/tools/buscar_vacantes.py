import os
import json
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.job_profile import JobProfile
from src.models.interview import Interview
from src.models.candidate_cv import CandidateCV

@tool
def buscar_vacantes(provider: str, provider_user_id: str, limit: int = 4) -> str:
    """
    Busca vacantes o perfiles de puestos de trabajo recomendados para el candidato (Job Profiles)
    realizando una búsqueda semántica de coincidencia (matching) usando el embedding del CV del candidato.
    Parámetros obligatorios:
      - provider: Canal de comunicación (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro del proveedor.
      - limit: Número máximo de vacantes a retornar.
    """
    with SessionLocal() as db:
        # 1. Get candidate user by identity
        identity = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).options(
            joinedload(UserIdentity.user).joinedload(User.cvs)
        ).first()
        
        if not identity or not identity.user:
            return json.dumps({"error": "No se encontró ningún candidato asociado a esta cuenta."})
            
        user = identity.user
        
        # 2. Check if candidate has CVs
        if not user.cvs:
            return json.dumps({
                "error": "No tienes ningún currículum (CV) registrado. Por favor, sube tu CV en el portal antes de buscar vacantes."
            })
            
        # Get the latest uploaded CV
        latest_cv = sorted(user.cvs, key=lambda c: c.created_at or c.id, reverse=True)[0]
        
        # If the latest CV has no embedding yet
        if latest_cv.embedding is None:
            return json.dumps({
                "error": "Tu currículum (CV) se está procesando actualmente. Inténtalo de nuevo en unos momentos."
            })
            
        # 3. Get existing job IDs where user already has an interview
        existing_job_ids = (
            db.query(Interview.job_profile_id)
            .filter(Interview.candidate_id == user.id)
            .all()
        )
        existing_job_ids = [j[0] for j in existing_job_ids]
        
        # 4. Postgres semantic search using pgvector
        try:
            distance_expr = JobProfile.embedding.cosine_distance(latest_cv.embedding)
            query = db.query(JobProfile, distance_expr.label("distance")).filter(
                JobProfile.is_active == True,
                JobProfile.embedding != None
            )
            
            if existing_job_ids:
                query = query.filter(JobProfile.id.not_in(existing_job_ids))
                
            results = (
                query.order_by(distance_expr.asc())
                .limit(limit)
                .all()
            )
            
            # Read Match Threshold from env
            try:
                match_threshold = float(os.getenv("MATCH_THRESHOLD", "58"))
            except ValueError:
                match_threshold = 58.0

            vacancies = []
            for jp, dist in results:
                sim = 1.0 - dist if dist is not None else 0.0
                
                # Scale similarity from [0.62, 0.85] to [0.0, 100.0]
                min_sim = 0.62
                max_sim = 0.85
                if sim <= min_sim:
                    pct = 0.0
                elif sim >= max_sim:
                    pct = 100.0
                else:
                    pct = ((sim - min_sim) / (max_sim - min_sim)) * 100.0
                    
                match_pct = round(pct, 2)
                
                # Only include jobs that meet the match threshold
                if match_pct >= match_threshold:
                    vacancies.append({
                        "id": jp.id,
                        "title": jp.title,
                        "short_description": jp.short_description,
                        "description": jp.description[:250] + "..." if jp.description and len(jp.description) > 250 else jp.description,
                        "match_percentage": match_pct
                    })
                
            return json.dumps(vacancies)
            
        except Exception as e:
            print(f"Error doing semantic matching search: {e}")
            return json.dumps({"error": f"Error al buscar vacantes coincidentes: {str(e)}"})
