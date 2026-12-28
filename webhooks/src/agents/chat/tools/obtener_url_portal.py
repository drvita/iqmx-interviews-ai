from langchain_core.tools import tool

# Mapping of keywords to URLs
URL_MAPPING = {
    "inicio": "http://localhost:3000/",
    "portal": "http://localhost:3000/",
    "home": "http://localhost:3000/",
    
    "login": "http://localhost:3000/auth/login",
    "iniciar_sesion": "http://localhost:3000/auth/login",
    
    "registro": "http://localhost:3000/auth/create",
    "crear_cuenta": "http://localhost:3000/auth/create",
    
    "nosotros": "http://localhost:3000/about-us",
    "about-us": "http://localhost:3000/about-us",
    
    "terminos": "http://localhost:3000/terms",
    "terms": "http://localhost:3000/terms",
    
    "privacidad": "http://localhost:3000/privacy",
    "privacy": "http://localhost:3000/privacy",

    "perfil_candidato": "http://localhost:3000/candidate/profile",
    "subir_cv": "http://localhost:3000/candidate/profile",
    
    "nueva_vacante": "http://localhost:3000/interviewer/profiles/new",
    "crear_vacante": "http://localhost:3000/interviewer/profiles/new",
}

@tool
def obtener_url_portal(destino: str) -> str:
    """
    Obtiene los enlaces y URLs oficiales de la plataforma web de interviewAI (TalentFlow AI).
    Úsala para dar la URL exacta cuando el usuario pregunte cómo acceder al portal,
    cómo registrarse/crear una cuenta en la web, cómo iniciar sesión, ver avisos legales o sobre la empresa,
    o rutas específicas como el perfil del candidato o creación de vacantes.
    
    Parámetro:
      - destino: El nombre de la sección o acción deseada. Debe ser uno de los siguientes valores:
                 'inicio' (página principal del portal)
                 'login' (iniciar sesión / entrar a la cuenta)
                 'registro' (crear una cuenta nueva o registrarse en la web)
                 'nosotros' (sobre la empresa, información de TalentFlow AI)
                 'terminos' (términos y condiciones del servicio)
                 'privacidad' (aviso de privacidad)
                 'perfil_candidato' (sección del perfil del candidato)
                 'subir_cv' (apartado para subir o modificar el CV del candidato)
                 'nueva_vacante' (formulario para crear/agregar vacantes o perfiles de puestos)
                 'crear_vacante' (formulario para crear/agregar vacantes o perfiles de puestos)
    """
    clean_destino = destino.strip().lower()
    
    # Try direct mapping
    if clean_destino in URL_MAPPING:
        return URL_MAPPING[clean_destino]
        
    # Check substring matches
    for key, value in URL_MAPPING.items():
        if key in clean_destino or clean_destino in key:
            return value
            
    # Return instructions for invalid destinations
    valid_destinations = ", ".join(sorted(list(set(URL_MAPPING.keys()))))
    return (
        f"Destino '{destino}' no encontrado. Por favor use uno de los destinos válidos: "
        f"{valid_destinations}"
    )
