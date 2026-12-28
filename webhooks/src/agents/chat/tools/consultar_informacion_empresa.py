import re

import httpx
from langchain_core.tools import tool

# Static local fallbacks matching the exact content of the static pages
FALLBACK_INFO = {
    "about-us": (
        "Sobre Nosotros:\n"
        "interviewAI es una plataforma de reclutamiento inteligente impulsada por inteligencia artificial. Nos dedicamos a simplificar y optimizar los procesos de contratación, permitiendo a los candidatos demostrar su verdadero potencial a través de evaluaciones interactivas de voz y video.\n\n"
        "Relación Corporativa:\n"
        "La plataforma interviewAI y todos sus servicios son operados, desarrollados y propiedad de IQISSMexico.\n\n"
        "Domicilio Físico:\n"
        "Actualmente operamos como un equipo completamente remoto. No contamos con una oficina física o dirección de atención al público.\n\n"
        "Información de Contacto:\n"
        "Si tienes alguna duda, comentario o necesitas soporte técnico, puedes contactarnos directamente vía WhatsApp al número +52 314 156 0219."
    ),
    "terms": (
        "Términos y Condiciones:\n"
        "Bienvenido a interviewAI. Estos términos y condiciones describen las reglas y regulaciones para el uso de nuestra plataforma de reclutamiento.\n"
        "Al acceder a este sitio web, asumimos que acepta estos términos y condiciones en su totalidad. No continúe utilizando interviewAI si no está de acuerdo con todos los términos y condiciones descritos en esta página.\n\n"
        "1. Uso de la Plataforma:\n"
        "Esta plataforma está diseñada para realizar evaluaciones laborales y entrevistas automatizadas utilizando Inteligencia Artificial. Acepta utilizar la plataforma únicamente para fines legítimos de postulación laboral o reclutamiento.\n"
        "No debe utilizar este sitio de ninguna manera que cause o pueda causar daños al sitio web o alteración de la disponibilidad o accesibilidad de interviewAI.\n\n"
        "2. Grabación de Audio y Video:\n"
        "Durante su evaluación de IA, la plataforma solicitará acceso para grabar su cámara y micrófono. Estas grabaciones se utilizan únicamente para evaluar su perfil para la vacante de trabajo postulada.\n\n"
        "3. Seguridad de la Cuenta:\n"
        "Si crea una cuenta de candidato o reclutador, usted es responsable de mantener la confidencialidad de sus credenciales y restringir el acceso a su cuenta."
    ),
    "privacy": (
        "Aviso de Privacidad:\n"
        "En cumplimiento con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares de México, IQISSMexico opera interviewAI protegiendo la privacidad de sus datos personales.\n\n"
        "1. Responsable del Tratamiento:\n"
        "IQISSMexico es responsable de la recopilación, tratamiento y protección de los datos personales que comparta en esta plataforma.\n\n"
        "2. Información Recopilada:\n"
        "Recopilamos datos de registro (nombre completo, correo electrónico, número de teléfono), detalles del perfil (fecha de nacimiento, género), documentos de CV subidos y grabaciones de audio/video generadas durante el proceso de evaluación.\n\n"
        "3. Finalidad del Tratamiento:\n"
        "Sus datos personales y grabaciones se procesan exclusivamente con el fin de analizar su compatibilidad profesional con los perfiles de vacantes, gestionar invitaciones de reclutamiento y calcular evaluaciones automatizadas de IA.\n\n"
        "4. Derechos ARCO:\n"
        "Usted tiene derecho a Acceder, Rectificar, Cancelar u Oponerse (ARCO) al tratamiento de sus datos contactándonos a través de nuestro canal de soporte oficial."
    )
}

def clean_html(html_content: str) -> str:
    """Removes script, style tags and all HTML markup, replacing excessive spaces."""
    # Remove script and style elements
    html_content = re.sub(r'<(script|style).*?>.*?</\1>', '', html_content, flags=re.DOTALL | re.IGNORECASE)
    # Remove HTML comments
    html_content = re.sub(r'<!--.*?-->', '', html_content, flags=re.DOTALL)
    # Remove all HTML tags
    text = re.sub(r'<[^>]*>', ' ', html_content)
    # Replace multiple spaces/newlines with a single space
    text = re.sub(r'\s+', ' ', text).strip()
    return text

@tool
def consultar_informacion_empresa(seccion: str) -> str:
    """
    Obtiene la información oficial corporativa de IQISSMexico y de la plataforma interviewAI.
    Se puede consultar información sobre la empresa, formas de contacto, términos y condiciones o el aviso de privacidad.
    Parámetros:
      - seccion: Debe ser exactamente uno de los siguientes valores:
                 'about-us' (sobre la empresa, quiénes somos, contacto, dirección/oficina, soporte, WhatsApp)
                 'terms' (términos y condiciones, uso de la plataforma, grabación de audio/video)
                 'privacy' (aviso de privacidad, datos recopilados, derechos ARCO, ley de protección de datos en México)
    """
    normalized_seccion = seccion.strip().lower()
    if normalized_seccion not in ("about-us", "terms", "privacy"):
        return f"Error: La sección '{seccion}' no es válida. Use 'about-us', 'terms' o 'privacy'."

    url = f"https://interview.iqissmexico.com/{normalized_seccion}"
    
    try:
        # Request with a 5 second timeout to prevent hanging the chat flow
        with httpx.Client(timeout=5.0) as client:
            response = client.get(url)
            if response.status_code == 200:
                cleaned_text = clean_html(response.text)
                # Ensure we got actual text contents, else fallback
                if cleaned_text and len(cleaned_text) > 100:
                    return cleaned_text
    except Exception:
        # Fallback to local copy on any exception/timeout/network error
        pass

    return FALLBACK_INFO[normalized_seccion]
