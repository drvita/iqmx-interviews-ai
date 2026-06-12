import json
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.interview import Interview

@tool
def obtener_notificaciones(email: str) -> str:
    """
    Obtiene las entrevistas agendadas, pendientes o completadas del candidato, filtrando por su correo electrónico.
    Parámetro obligatorio:
      - email: Correo electrónico del candidato con el que está registrado.
    """
    with SessionLocal() as db:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            return json.dumps({"status": "error", "message": f"No se encontró ningún candidato registrado con el correo {email}."})
            
        interviews = db.query(Interview).filter(
            Interview.candidate_id == user.id
        ).options(
            joinedload(Interview.job_profile)
        ).order_by(Interview.created_at.desc()).all()
        
        if not interviews:
            return json.dumps({"status": "ok", "message": "No tienes entrevistas o notificaciones pendientes en este momento."})
            
        results = []
        for i in interviews:
            results.append({
                "interview_id": i.id,
                "job_title": i.job_profile.title if i.job_profile else "Puesto no definido",
                "status": i.status,
                "scheduled_at": i.scheduled_at.isoformat() if i.scheduled_at else None,
                "score": float(i.score) if i.score is not None else None,
                "created_at": i.created_at.isoformat() if i.created_at else None
            })
            
        return json.dumps(results)
