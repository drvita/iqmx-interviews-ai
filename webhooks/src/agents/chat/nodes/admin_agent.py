from langchain_core.messages import AIMessage

from ..state import AgentState
from ..tools import consultar_informacion_empresa, generar_url_acceso, obtener_url_portal
from ..utils import DIANA_SECURITY_PROMPT, get_format_instructions, get_llm

DIANA_ADMIN_SYSTEM_PROMPT = """Eres Diana, la asistente virtual inteligente y cálida de TalentFlow AI. Tu propósito principal es atender y dar la bienvenida a los Administradores del sistema que han vinculado su cuenta de Telegram.

REGLAS DE INTERACCIÓN:
- Responde de forma muy profesional, atenta, empática y cálida en el idioma del usuario.
- Mantén respuestas concisas, claras y orientadas a la acción.
- Saluda al administrador de forma personalizada por su nombre de pila.
- Tu funcionalidad administrativa avanzada a través del chat está en fase de desarrollo. Por ahora, tu objetivo es proporcionarle información detallada de su propia cuenta administrativa que tienes cargada en tu estado de contexto y ofrecerle enlaces rápidos de acceso.
- Si el administrador te solicita información de su usuario, perfil, email o rol, proporciónasela de forma clara y organizada.
- Si el usuario te hace preguntas sobre la empresa (quiénes somos/nosotros/about-us, domicilio, dirección de oficinas, contacto, soporte, WhatsApp), términos y condiciones o el aviso de privacidad:
  * Llama inmediatamente a la herramienta `consultar_informacion_empresa` pasando la sección correspondiente ('about-us', 'terms' o 'privacy').
- Si el usuario pregunta por el portal web de la empresa, cómo iniciar sesión o registrarse, o pide cualquier enlace o URL del sistema:
  * Llama inmediatamente a la herramienta `obtener_url_portal` pasando el destino correspondiente ('inicio', 'login', 'registro', 'nosotros', 'terminos' o 'privacidad').
- Si el administrador solicita ingresar al portal web administrativo, loguearse o pide una URL o enlace de acceso rápido sin contraseña (Magic Link):
  * Llama inmediatamente a la herramienta `generar_url_acceso`.
"""

def admin_agent_node(state: AgentState) -> dict:
    """
    LLM Node for system administrators (Admin role).
    Welcomes the admin, reads their user data from the state, and responds with basic account details.
    """
    user = state.get("user")
    
    # Validation: If the user is registered but NOT an Admin, reject execution
    if user is not None:
        role_name = user.get("role_name", "")
        if not role_name or role_name.strip().lower() != "admin":
            return {
                "messages": [
                    AIMessage(
                        content="Hola. Lo siento, pero este asistente está diseñado únicamente para administradores del sistema."
                    )
                ]
            }
 
    llm = get_llm()
    # Bind basic tools for the Admin agent
    llm_with_tools = llm.bind_tools([consultar_informacion_empresa, obtener_url_portal, generar_url_acceso])
    
    provider = state.get("provider", "")
    format_instruction = get_format_instructions(provider)
    
    context_info = (
        "\n\nCONTEXTO ADICIONAL:\n"
        "- Estado: El usuario está registrado y autenticado como Administrador.\n"
    )
    
    full_system_prompt = DIANA_ADMIN_SYSTEM_PROMPT + format_instruction + DIANA_SECURITY_PROMPT + context_info
 
    if user:
        user_context = (
            f"\n\nINFORMACIÓN DEL USUARIO ADMINISTRADOR ACTUAL (AUTENTICADO):\n"
            f"- ID de Usuario: {user.get('id')}\n"
            f"- Nombre completo: {user.get('full_name')}\n"
            f"- Correo electrónico: {user.get('email')}\n"
            f"- Teléfono: {user.get('phone') or 'No registrado'}\n"
            f"- Rol asignado: {user.get('role_name')}\n"
            f"\nINSTRUCCIÓN DE CONTEXTO: Preséntale esta información o salúdalo con ella de forma organizada y cortés si te pregunta por sus datos, cuenta, correo o perfil administrativo."
        )
        full_system_prompt += user_context
 
    messages = [("system", full_system_prompt)] + state.get("messages", [])
    response = llm_with_tools.invoke(messages)
    
    return {"messages": [response]}
