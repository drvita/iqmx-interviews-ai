import logging
import os

import httpx

logger = logging.getLogger(__name__)

CANDIDATE_WELCOME_HTML = """<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Bienvenido a Interviewer AI</title>
</head>
<body style="font-family: sans-serif; color: #333; line-height: 1.6; padding: 20px; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; background-color: #ffffff;">
    <div style="text-align: center; margin-bottom: 20px;">
        <span style="font-size: 24px; font-weight: bold; color: #6366f1;">Interviewer AI</span>
    </div>
    <hr style="border: 0; border-top: 1px solid #e5e7eb; margin-bottom: 20px;">
    <h2>¡Hola, {full_name}!</h2>
    <p>Te damos la más cálida bienvenida a <strong>Interviewer AI</strong>, la plataforma inteligente de entrevistas de trabajo operada por IQISSMexico.</p>
    <p>Se ha creado tu cuenta como <strong>Candidato</strong>. A continuación, te proporcionamos tus credenciales de acceso temporal para ingresar al portal:</p>
    
    <div style="background-color: #f4f4f5; padding: 15px; border-radius: 8px; font-family: monospace; margin: 15px 0; border: 1px solid #e4e4e7;">
        <strong>Usuario (Email):</strong> {email}<br>
        <strong>Contraseña Temporal:</strong> {password}
    </div>
    
    <p>Te recomendamos ingresar al portal para completar tu perfil, subir tu currículum y realizar tus simulaciones y evaluaciones de voz:</p>
    <p style="text-align: center; margin-top: 25px;">
        <a href="https://interview.iqissmexico.com" style="background-color: #6366f1; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.2);">Acceder al Portal del Candidato</a>
    </p>
    
    <hr style="border: 0; border-top: 1px solid #e5e7eb; margin-top: 30px; margin-bottom: 15px;">
    <p style="font-size: 11px; color: #71717a; text-align: center;">
        Este es un correo automático de seguridad. Por favor, no respondas a este mensaje.<br>
        © 2026 IQISSMexico. Todos los derechos reservados.
    </p>
</body>
</html>
"""

INTERVIEWER_WELCOME_HTML = """<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Bienvenido a Interviewer AI</title>
</head>
<body style="font-family: sans-serif; color: #333; line-height: 1.6; padding: 20px; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; background-color: #ffffff;">
    <div style="text-align: center; margin-bottom: 20px;">
        <span style="font-size: 24px; font-weight: bold; color: #059669;">Interviewer AI</span>
    </div>
    <hr style="border: 0; border-top: 1px solid #e5e7eb; margin-bottom: 20px;">
    <h2>¡Estimado/a {full_name}!</h2>
    <p>Le damos la más cordial bienvenida a <strong>Interviewer AI</strong>, la plataforma de reclutamiento inteligente diseñada para PyMEs y operada por IQISSMexico.</p>
    <p>Se ha registrado su cuenta y empresa (<strong>{company_name}</strong>) con el rol de <strong>Entrevistador</strong>. A continuación, le proporcionamos sus credenciales de acceso temporal:</p>
    
    <div style="background-color: #f4f4f5; padding: 15px; border-radius: 8px; font-family: monospace; margin: 15px 0; border: 1px solid #e4e4e7;">
        <strong>Usuario (Email):</strong> {email}<br>
        <strong>Contraseña Temporal:</strong> {password}
    </div>
    
    <p>Le invitamos a ingresar al portal administrativo para comenzar a crear perfiles de vacantes, configurar prompts de evaluación e invitar a sus candidatos:</p>
    <p style="text-align: center; margin-top: 25px;">
        <a href="https://interview.iqissmexico.com" style="background-color: #059669; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; box-shadow: 0 4px 6px -1px rgba(5, 150, 105, 0.2);">Acceder a la Consola Administrativa</a>
    </p>
    
    <hr style="border: 0; border-top: 1px solid #e5e7eb; margin-top: 30px; margin-bottom: 15px;">
    <p style="font-size: 11px; color: #71717a; text-align: center;">
        Este es un correo automático de seguridad. Por favor, no respondas a este mensaje.<br>
        © 2026 IQISSMexico. Todos los derechos reservados.
    </p>
</body>
</html>
"""

class MailtrapMailer:
    def __init__(self):
        self.api_token = os.getenv("MAILTRAP_API_TOKEN")
        self.inbox_id = os.getenv("MAILTRAP_INBOX_ID", "4711059")
        self.sender_email = os.getenv("MAILTRAP_SENDER_EMAIL", "hello@example.com")
        self.sender_name = os.getenv("MAILTRAP_SENDER_NAME", "Interviewer AI")
        
        app_env = os.getenv("APP_ENV", "development").strip().lower()
        if app_env == "production":
            self.api_url = "https://send.api.mailtrap.io/api/send"
        else:
            self.api_url = f"https://sandbox.api.mailtrap.io/api/send/{self.inbox_id}"

    def send_welcome_email(
        self, 
        to_email: str, 
        full_name: str, 
        password: str, 
        role: str, 
        company_name: str | None = None
    ) -> bool:
        """
        Sends a welcome email using Mailtrap's API synchronously.
        Requires a temporary password.
        Supports 'candidate' or 'interviewer' roles.
        """
        if not self.api_token:
            logger.warning("MAILTRAP_API_TOKEN is not set. Skipping email sending.")
            return False

        role_clean = role.strip().lower()
        if role_clean == "candidate":
            subject = "Bienvenido a Interviewer AI - Tus accesos de Candidato"
            html_content = CANDIDATE_WELCOME_HTML.format(
                full_name=full_name,
                email=to_email,
                password=password
            )
            text_content = f"Hola {full_name}, bienvenido a Interviewer AI. Tu contraseña temporal de acceso es: {password}"
            category = "Candidate Welcome"
        elif role_clean == "interviewer":
            subject = "Bienvenido a Interviewer AI - Tus accesos de Entrevistador"
            comp_name = company_name or "Su Empresa"
            html_content = INTERVIEWER_WELCOME_HTML.format(
                full_name=full_name,
                company_name=comp_name,
                email=to_email,
                password=password
            )
            text_content = f"Hola {full_name}, bienvenido a Interviewer AI. Tu contraseña temporal de acceso es: {password}"
            category = "Interviewer Welcome"
        else:
            logger.error(f"Unknown role for welcome email: {role}")
            return False

        return self._send(
            to_email=to_email,
            subject=subject,
            html_content=html_content,
            text_content=text_content,
            category=category
        )

    def _send(
        self, 
        to_email: str, 
        subject: str, 
        html_content: str, 
        text_content: str, 
        category: str
    ) -> bool:
        """
        Sends an email using Mailtrap's API.
        """
        if not self.api_token:
            logger.warning("MAILTRAP_API_TOKEN is not set. Skipping email sending.")
            return False

        headers = {
            "Authorization": f"Bearer {self.api_token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "from": {
                "email": self.sender_email,
                "name": self.sender_name
            },
            "to": [
                {
                    "email": to_email
                }
            ],
            "subject": subject,
            "html": html_content,
            "text": text_content,
            "category": category
        }

        try:
            with httpx.Client() as client:
                response = client.post(self.api_url, headers=headers, json=payload, timeout=10.0)
                response.raise_for_status()
                logger.info(f"Email successfully sent to {to_email} with category {category}")
                return True
        except Exception as e:
            logger.error(f"Failed to send email to {to_email} via Mailtrap: {e}")
            return False

