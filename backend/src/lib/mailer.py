import logging
import os

import httpx

logger = logging.getLogger(__name__)

def _load_template(filename: str) -> str:
    """
    Helper to load HTML template files dynamically from backend/src/templates/emails.
    """
    try:
        current_dir = os.path.dirname(os.path.abspath(__file__))
        template_path = os.path.join(current_dir, "..", "templates", "emails", filename)
        if os.path.exists(template_path):
            with open(template_path, "r", encoding="utf-8") as f:
                return f.read()
        logger.error(f"Email template not found at {template_path}")
    except Exception as e:
        logger.exception(f"Error loading email template {filename}: {e}")
    return ""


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
        role: str, 
        company_name: str | None = None,
        password: str | None = None
    ) -> bool:
        """
        Sends a welcome email using Mailtrap's API synchronously.
        If a password is provided, sends a welcome email with temporary credentials.
        Supports 'candidate' or 'interviewer' roles.
        """
        if not self.api_token:
            logger.warning("MAILTRAP_API_TOKEN is not set. Skipping email sending.")
            return False

        role_clean = role.strip().lower()
        if role_clean == "candidate":
            subject = "Bienvenido a Interviewer AI - Cuenta de Candidato"
            if password:
                template = _load_template("candidate_welcome_temp_password.html")
                html_content = template.format(
                    full_name=full_name,
                    email=to_email,
                    password=password
                )
                text_content = f"Hola {full_name}, bienvenido a Interviewer AI. Tu contraseña temporal de acceso es: {password}"
            else:
                template = _load_template("candidate_welcome.html")
                html_content = template.format(
                    full_name=full_name,
                    email=to_email
                )
                text_content = f"Hola {full_name}, bienvenido a Interviewer AI. Tu cuenta ha sido registrada con éxito."
            category = "Candidate Welcome"
        elif role_clean == "interviewer":
            subject = "Bienvenido a Interviewer AI - Cuenta de Entrevistador"
            comp_name = company_name or "Su Empresa"
            if password:
                template = _load_template("interviewer_welcome_temp_password.html")
                html_content = template.format(
                    full_name=full_name,
                    company_name=comp_name,
                    email=to_email,
                    password=password
                )
                text_content = f"Hola {full_name}, bienvenido a Interviewer AI. Tu contraseña temporal de acceso es: {password}"
            else:
                template = _load_template("interviewer_welcome.html")
                html_content = template.format(
                    full_name=full_name,
                    company_name=comp_name,
                    email=to_email
                )
                text_content = f"Hola {full_name}, bienvenido a Interviewer AI. Su cuenta y empresa ({comp_name}) han sido registradas con éxito."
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


    def send_cv_validation_email(
        self,
        to_email: str,
        full_name: str,
        cv_title: str,
        is_valid: bool,
        score: float,
        validation_notes: str,
        preferred_language: str = "es"
    ) -> bool:
        """
        Sends a CV validation and scoring result email in the candidate's preferred language.
        """
        lang = preferred_language.strip().lower()
        if lang not in ["es", "en"]:
            lang = "es"

        # Translations mapping
        translations = {
            "es": {
                "valid_status": "VÁLIDO",
                "invalid_status": "REVISIÓN REQUERIDA",
                "subject": "Resultados del procesamiento de tu currículum",
                "greeting": "¡Hola",
                "processed": "Hemos procesado y validado tu currículum",
                "status_lbl": "Estado de Validación",
                "score_lbl": "Puntuación de Calidad",
                "details_lbl": "Detalles y Retroalimentación",
                "portal_lbl": "Puedes ver más detalles e iniciar simulaciones ingresando al portal",
                "btn_lbl": "Ir al Portal del Candidato",
                "footer": "Este es un correo automático de seguridad. Por favor, no respondas a este mensaje.<br>© 2026 TalentFlow AI. Todos los derechos reservados.",
                "no_notes": "No hay notas adicionales.",
                "text_greeting": "Hola",
                "text_processed": "Hemos procesado tu CV",
                "text_status": "Estado",
                "text_score": "Calificación",
                "text_notes": "Notas"
            },
            "en": {
                "valid_status": "VALID",
                "invalid_status": "REVIEW REQUIRED",
                "subject": "Resume Processing Results",
                "greeting": "Hello",
                "processed": "We have processed and validated your resume",
                "status_lbl": "Validation Status",
                "score_lbl": "Quality Score",
                "details_lbl": "Details and Feedback",
                "portal_lbl": "You can see more details and start simulations by logging into the portal",
                "btn_lbl": "Go to Candidate Portal",
                "footer": "This is an automated security email. Please do not reply to this message.<br>© 2026 TalentFlow AI. All rights reserved.",
                "no_notes": "No additional notes.",
                "text_greeting": "Hello",
                "text_processed": "We have processed your CV",
                "text_status": "Status",
                "text_score": "Score",
                "text_notes": "Notes"
            }
        }

        t = translations[lang]

        status_text = t["valid_status"] if is_valid else t["invalid_status"]
        if is_valid:
            bg_color = "#ecfdf5"
            border_color = "#10b981"
            text_color = "#065f46"
        else:
            bg_color = "#fef2f2"
            border_color = "#ef4444"
            text_color = "#991b1b"

        subject = f"{t['subject']} - {status_text}"
        
        html_template = _load_template("cv_validation.html")
        if not html_template:
            logger.error("Failed to load template 'cv_validation.html'. Aborting email send.")
            return False

        html_content = html_template.format(
            subject=subject,
            greeting=t["greeting"],
            full_name=full_name,
            processed=t["processed"],
            cv_title=cv_title,
            status_lbl=t["status_lbl"],
            status_text=status_text,
            score_lbl=t["score_lbl"],
            score=int(score) if score is not None else 0,
            bg_color=bg_color,
            border_color=border_color,
            text_color=text_color,
            details_lbl=t["details_lbl"],
            validation_notes=validation_notes.replace("\n", "<br>") if validation_notes else t["no_notes"],
            portal_lbl=t["portal_lbl"],
            btn_lbl=t["btn_lbl"],
            footer=t["footer"]
        )

        text_content = (
            f"{t['text_greeting']} {full_name},\n\n"
            f"{t['text_processed']} '{cv_title}'.\n"
            f"{t['text_status']}: {status_text}\n"
            f"{t['text_score']}: {score}/100\n\n"
            f"{t['text_notes']}:\n{validation_notes}"
        )

        return self._send(
            to_email=to_email,
            subject=subject,
            html_content=html_content,
            text_content=text_content,
            category="CV Validation"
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
