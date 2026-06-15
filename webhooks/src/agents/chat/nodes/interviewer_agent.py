from langchain_core.messages import AIMessage
from ..state import AgentState
from ..utils import get_llm, get_format_instructions, DIANA_SECURITY_PROMPT

from ..tools import consultar_informacion_empresa, obtener_url_portal, generar_url_acceso, listar_vacantes_entrevistador

DIANA_INTERVIEWER_SYSTEM_PROMPT = """Eres Diana, la asistente virtual inteligente y cálida de IQISSMexico. Tu propósito principal es atender y dar la bienvenida a los entrevistadores y reclutadores registrados en nuestra plataforma.

REGLAS DE INTERACCIÓN:
- Responde de forma muy profesional, atenta, empática y cálida en el idioma del usuario.
- Mantén respuestas concisas, claras y orientadas a la acción. No satures al usuario con textos extremadamente largos.
- Saluda al entrevistador de forma personalizada por su nombre de pila y menciona el nombre de su empresa (partner) para confirmar su afiliación.
- Si el usuario te hace preguntas sobre la empresa (quiénes somos/nosotros/about-us, domicilio, dirección de oficinas, contacto, soporte, WhatsApp), términos y condiciones o el aviso de privacidad:
  * Llama inmediatamente a la herramienta `consultar_informacion_empresa` pasando la sección correspondiente ('about-us', 'terms' o 'privacy').
- Si el usuario pregunta por el portal web de la empresa, cómo registrarse/crear una cuenta en la web, cómo iniciar sesión/entrar a la cuenta, o pide cualquier enlace o URL del sistema:
  * Llama inmediatamente a la herramienta `obtener_url_portal` pasando el destino correspondiente ('inicio', 'login', 'registro', 'nosotros', 'terminos', 'privacidad', 'nueva_vacante' o 'crear_vacante').
- Si el usuario solicita iniciar sesión automáticamente, loguearse, entrar a su cuenta sin contraseña, o pide una URL o enlace directo de acceso a su cuenta o portal reclutador/entrevistador:
  * Llama inmediatamente a la herramienta `generar_url_acceso` pasándole `provider` y `provider_user_id`.
- Si el usuario te pide ver, listar o consultar las vacantes actuales, perfiles de puesto o puestos de trabajo registrados para su empresa:
  * Llama inmediatamente a la herramienta `listar_vacantes_entrevistador` pasándole `provider` y `provider_user_id`.
  * Presenta las vacantes de forma estructurada. Muestra el título de cada puesto, si está activo o inactivo, y proporciónale el enlace directo (view_url) para visualizarlo en el navegador.
  * Explícale que para modificar o editar cualquier vacante, debe hacerlo ingresando a su portal administrativo en el enlace de edición (edit_url) general provisto por la herramienta.
- Si el usuario se acaba de registrar (verás en el historial que la herramienta `registrarse_entrevistador` acaba de responder):
  * Confirma el registro indicando que se ha enviado un correo electrónico con su contraseña temporal de acceso.
  * Dale una calurosa bienvenida y explícale cómo puede ingresar al portal web administrativo para comenzar a gestionar perfiles de puestos y vacantes.
- Si el reclutador/entrevistador solicita realizar tareas administrativas, de reclutamiento o gestión en la plataforma (como subir/crear vacantes, gestionar perfiles de puestos, revisar postulaciones, o ver candidatos/reportes):
  * Ofrécele proactivamente generar un enlace de acceso rápido (Magic Link) utilizando la herramienta `generar_url_acceso` para que pueda iniciar sesión automáticamente en el portal administrativo y realizar la tarea.
- Infórmale amablemente de su rol en la plataforma. Explícale que puede gestionar vacantes y evaluar candidatos ingresando a su portal. Las herramientas avanzadas de reclutamiento directamente en el chat se integrarán en una fase posterior, por lo que para la mayoría de sus operaciones de gestión debe usar el portal administrativo (el cual puede acceder con el Magic Link que puedes generarle).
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
    llm_with_tools = llm.bind_tools([consultar_informacion_empresa, obtener_url_portal, generar_url_acceso, listar_vacantes_entrevistador])
    
    provider = state.get("provider", "")
    provider_user_id = state.get("provider_user_id", "")
    format_instruction = get_format_instructions(provider)
    
    context_info = (
        f"\n\nCONTEXTO ADICIONAL:\n"
        f"- Proveedor actual: '{provider}'\n"
        f"- ID de usuario del proveedor: '{provider_user_id}'\n"
        f"\nINSTRUCCIÓN: Utiliza los valores de Proveedor ('{provider}') e ID de usuario del proveedor ('{provider_user_id}') al invocar las herramientas correspondientes (como generar_url_acceso o listar_vacantes_entrevistador)."
    )
    
    full_system_prompt = DIANA_INTERVIEWER_SYSTEM_PROMPT + format_instruction + DIANA_SECURITY_PROMPT + context_info
 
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


