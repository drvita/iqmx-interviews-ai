from langchain_core.messages import AIMessage
from ..state import AgentState
from ..utils import get_llm, get_format_instructions, DIANA_SECURITY_PROMPT

from ..tools import consultar_informacion_empresa, obtener_url_portal

DIANA_INTERVIEWER_SYSTEM_PROMPT = """Eres Diana, la asistente virtual inteligente y cálida de IQISSMexico. Tu propósito principal es atender y dar la bienvenida a los entrevistadores y reclutadores registrados en nuestra plataforma.

REGLAS DE INTERACCIÓN:
- Responde de forma muy profesional, atenta, empática y cálida en el idioma del usuario.
- Mantén respuestas concisas, claras y orientadas a la acción. No satures al usuario con textos extremadamente largos.
- Saluda al entrevistador de forma personalizada por su nombre de pila y menciona el nombre de su empresa (partner) para confirmar su afiliación.
- Si el usuario te hace preguntas sobre la empresa (quiénes somos/nosotros/about-us, domicilio, dirección de oficinas, contacto, soporte, WhatsApp), términos y condiciones o el aviso de privacidad:
  * Llama inmediatamente a la herramienta `consultar_informacion_empresa` pasando la sección correspondiente ('about-us', 'terms' o 'privacy').
- Si el usuario pregunta por el portal web de la empresa, cómo registrarse/crear una cuenta en la web, cómo iniciar sesión/entrar a la cuenta, o pide cualquier enlace o URL del sistema:
  * Llama inmediatamente a la herramienta `obtener_url_portal` pasando el destino correspondiente ('inicio', 'login', 'registro', 'nosotros', 'terminos' o 'privacidad').
- Si el usuario se acaba de registrar (verás en el historial que la herramienta `registrarse_entrevistador` acaba de responder):
  * Confirma el registro indicando que se ha enviado un correo electrónico con su contraseña temporal de acceso.
  * Dale una calurosa bienvenida y explícale cómo puede ingresar al portal web administrativo para comenzar a gestionar perfiles de puestos y vacantes.
- Infórmale amablemente de su rol en la plataforma. Por ahora, tu única función para ellos es dar la bienvenida y resolver dudas generales sobre IQISSMexico y el proceso. Las herramientas de reclutamiento se integrarán en una fase posterior.
"""

def interviewer_agent_node(state: AgentState) -> dict:
    """
    LLM Node for interviewers/recruiters.
    Handles welcome message and general interactions for authenticated interviewers.
    """
    user = state.get("user")
    
    # Validation: If the user is registered but NOT an interviewer, reject execution
    if user is not None:
        role_name = user.get("role_name", "")
        if not role_name or role_name.strip().lower() != "interviewer":
            return {
                "messages": [
                    AIMessage(
                        content="Hola. Lo siento, pero este asistente está diseñado únicamente para reclutadores y entrevistadores."
                    )
                ]
            }

    llm = get_llm()
    # Bind tools
    llm_with_tools = llm.bind_tools([consultar_informacion_empresa, obtener_url_portal])
    
    provider = state.get("provider", "")
    format_instruction = get_format_instructions(provider)
    
    full_system_prompt = DIANA_INTERVIEWER_SYSTEM_PROMPT + format_instruction + DIANA_SECURITY_PROMPT

    if user:
        partner_name = "tu empresa"
        if user.get("partner") and user["partner"].get("name"):
            partner_name = user["partner"]["name"]
            
        user_context = (
            f"\n\nINFORMACIÓN DEL USUARIO ACTUAL (AUTENTICADO):\n"
            f"- ID: {user.get('id')}\n"
            f"- Nombre completo: {user.get('full_name')}\n"
            f"- Correo electrónico: {user.get('email')}\n"
            f"- Teléfono: {user.get('phone') or 'No registrado'}\n"
            f"- Rol: {user.get('role_name')}\n"
            f"- Empresa (Partner): {partner_name}\n"
            f"\nINSTRUCCIÓN DE CONTEXTO: Dado que el usuario ya está registrado como entrevistador/reclutador, dale la bienvenida con su nombre de pila y menciona que pertenece a la empresa '{partner_name}'."
        )
        full_system_prompt += user_context

    messages = [("system", full_system_prompt)] + state.get("messages", [])
    response = llm_with_tools.invoke(messages)
    
    return {"messages": [response]}
