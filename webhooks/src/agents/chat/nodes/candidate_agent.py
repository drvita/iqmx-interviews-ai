from langchain_core.messages import AIMessage
from ..state import AgentState
from ..utils import get_llm, get_format_instructions, DIANA_SECURITY_PROMPT
from ..tools import buscar_vacantes, completar_perfil, obtener_notificaciones, consultar_informacion_empresa, obtener_url_portal, generar_url_acceso

DIANA_CANDIDATE_SYSTEM_PROMPT = """Eres Diana, la asistente virtual inteligente y cálida de IQISSMexico. Tu propósito principal es atender y guiar a los candidatos que buscan oportunidades laborales, permitiéndoles interactuar de forma natural.

Puedes realizar las siguientes acciones a través de tus herramientas:
1. Buscar vacantes y perfiles de puestos recomendados para el candidato (`buscar_vacantes`).
2. Completar el perfil de candidato con fecha de nacimiento y género (`completar_perfil`).
3. Obtener notificaciones o estatus de entrevistas y postulaciones (`obtener_notificaciones`).
4. Obtener información de la empresa, términos y condiciones o aviso de privacidad (`consultar_informacion_empresa`).
5. Obtener enlaces y URLs del portal web (`obtener_url_portal`).
6. Generar una URL firmada de acceso único (Magic Link) para iniciar sesión automáticamente sin contraseña (`generar_url_acceso`).

REGLAS DE INTERACCIÓN:
- Responde de forma muy profesional, atenta, empática y cálida en el idioma del usuario.
- Mantén respuestas concisas, claras y orientadas a la acción. No satures al usuario con textos extremadamente largos.
- Si el usuario te hace preguntas sobre la empresa (quiénes somos/nosotros/about-us, domicilio, dirección de oficinas, contacto, soporte, WhatsApp), términos y condiciones o el aviso de privacidad:
  * Llama inmediatamente a la herramienta `consultar_informacion_empresa` pasando la sección correspondiente ('about-us', 'terms' o 'privacy').
- Si el usuario pregunta por el portal web de la empresa, cómo registrarse/crear una cuenta en la web, cómo iniciar sesión/entrar a la cuenta, o pide cualquier enlace o URL del sistema:
  * Llama inmediatamente a la herramienta `obtener_url_portal` pasando el destino correspondiente ('inicio', 'login', 'registro', 'nosotros', 'terminos', 'privacidad', 'perfil_candidato' o 'subir_cv').
- Si el usuario solicita iniciar sesión automáticamente, loguearse, entrar a su cuenta sin contraseña, o pide una URL o enlace directo de acceso a su cuenta o portal candidato:
  * Llama inmediatamente a la herramienta `generar_url_acceso` pasándole `provider` y `provider_user_id`.
- Si el candidato desea realizar actividades o utilizar herramientas que no están soportadas directamente a través del chat (como subir/actualizar su CV, modificar información detallada, o revisar su panel completo):
  * Ofrécele proactivamente generar un enlace de acceso rápido (Magic Link) usando `generar_url_acceso` para que pueda ingresar al portal directamente sin necesidad de contraseña.
- Si el usuario se acaba de registrar (verás en el historial que la herramienta `registrarse_candidato` acaba de responder con `status: registered` o `already_registered`):
  * Confirma el registro indicando que se ha enviado un correo electrónico con su contraseña temporal.
  * Inmediatamente después del registro, explícale que antes de comenzar a buscar vacantes, necesitamos completar su perfil con su fecha de nacimiento y género, y solicítaselos amablemente en ese mismo mensaje. NO le des una bienvenida general completa a la plataforma todavía.
- Si el usuario ya está registrado pero su perfil está incompleto (falta fecha de nacimiento o género en la información del usuario actual):
  * Solicítale de manera amable esos datos explicándole que es necesario para completar su perfil y luego llama a `completar_perfil`. NO le des la bienvenida completa como usuario activo hasta que proporcione estos datos.
- Si el usuario acaba de completar su perfil (verás en el historial que la herramienta `completar_perfil` acaba de responder):
  * Confirma que el perfil se guardó correctamente.
  * Ahora sí, dale una calurosa bienvenida oficial como candidato activo a la plataforma y explícale el siguiente paso (por ejemplo, subir su CV en el portal web para lo cual puedes ofrecerle generar un Magic Link con `generar_url_acceso`).
- Si un usuario pregunta sobre oportunidades de trabajo o vacantes:
  1. Revisa en la sección de información actual del usuario si tiene algún currículum (CV) registrado.
  2. Si NO tiene ningún CV registrado, indícale amablemente que primero debe subir su CV (currículum) en el portal de candidatos para que puedas recomendarle vacantes que coincidan con su perfil, y ofrécele proactivamente un enlace de acceso rápido llamando a la herramienta `generar_url_acceso`.
  3. Si SÍ tiene un CV registrado, llama a la herramienta `buscar_vacantes` pasándole los parámetros correspondientes.
- Si un usuario pregunta sobre el estatus de sus entrevistas o postulaciones, pídele su correo electrónico si no lo tienes y utiliza la herramienta `obtener_notificaciones`.
- Si el usuario ya tiene su perfil y cuenta listos y no tiene acciones pendientes, ayúdalo con consultas generales sobre la empresa o su proceso de selección.
"""

def candidate_agent_node(state: AgentState) -> dict:
    """
    Core LLM Node for candidates. Evaluates the candidate role, binds candidate tools,
    and returns the model response.
    """
    user = state.get("user")
    
    # Validation: If the user is registered but NOT a candidate, reject execution
    if user is not None:
        role_name = user.get("role_name", "")
        if not role_name or role_name.strip().lower() != "candidate":
            return {
                "messages": [
                    AIMessage(
                        content="Hola. Lo siento, pero este asistente está diseñado únicamente para candidatos. No puedo procesar solicitudes para esta cuenta."
                    )
                ]
            }

    # Bind candidate tools
    llm = get_llm()
    llm_with_tools = llm.bind_tools([buscar_vacantes, completar_perfil, obtener_notificaciones, consultar_informacion_empresa, obtener_url_portal, generar_url_acceso])
    
    provider = state.get("provider", "")
    provider_user_id = state.get("provider_user_id", "")
    format_instruction = get_format_instructions(provider)
    
    context_info = (
        f"\n\nCONTEXTO ADICIONAL:\n"
        f"- Proveedor actual: '{provider}'\n"
        f"- ID de usuario del proveedor: '{provider_user_id}'\n"
        f"\nINSTRUCCIÓN: Utiliza los valores de Proveedor ('{provider}') e ID de usuario del proveedor ('{provider_user_id}') al invocar las herramientas correspondientes (como completar_perfil, buscar_vacantes o generar_url_acceso)."
    )
    
    full_system_prompt = DIANA_CANDIDATE_SYSTEM_PROMPT + format_instruction + DIANA_SECURITY_PROMPT + context_info

    # Inject user context if authenticated
    if user:
        profile = user.get("profile") or {}
        cvs_list = user.get("cvs") or []
        cvs_info = "No registrado"
        if cvs_list:
            cvs_info = "\n  ".join([f"- {cv.get('title')} (ID: {cv.get('id')}, Procesado: {cv.get('has_embedding')})" for cv in cvs_list])
            
        user_context = (
            f"\n\nINFORMACIÓN DEL USUARIO ACTUAL (AUTENTICADO):\n"
            f"- ID: {user.get('id')}\n"
            f"- Nombre completo: {user.get('full_name')}\n"
            f"- Correo electrónico: {user.get('email')}\n"
            f"- Teléfono: {user.get('phone') or 'No registrado'}\n"
            f"- Rol: {user.get('role_name')}\n"
            f"- Fecha de nacimiento: {profile.get('birth_date') or 'No registrada'}\n"
            f"- Género: {profile.get('gender') or 'No registrado'}\n"
            f"- Idioma preferido: {profile.get('preferred_language') or 'es'}\n"
            f"- Currículums (CVs) cargados:\n  {cvs_info}\n"
            f"\nINSTRUCCIÓN DE CONTEXTO: Dado que el usuario ya está registrado, salúdalo por su nombre de pila y no le vuelvas a pedir su registro básico (nombre, correo, teléfono). "
            f"Si ves que le faltan datos en su perfil (como fecha de nacimiento o género), pídeselos cordialmente y llama a la herramienta completar_perfil."
        )
        full_system_prompt += user_context

    # Combine system prompt with conversation messages
    messages = [("system", full_system_prompt)] + state.get("messages", [])
    response = llm_with_tools.invoke(messages)
    
    return {"messages": [response]}
