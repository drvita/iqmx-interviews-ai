from langchain_core.tools import tool

# Mapping of keywords to URLs
URL_MAPPING = {
    "inicio": "https://interview.iqissmexico.com/",
    "portal": "https://interview.iqissmexico.com/",
    "home": "https://interview.iqissmexico.com/",
    
    "login": "https://interview.iqissmexico.com/auth/login",
    "iniciar_sesion": "https://interview.iqissmexico.com/auth/login",
    
    "registro": "https://interview.iqissmexico.com/auth/create",
    "crear_cuenta": "https://interview.iqissmexico.com/auth/create",
    
    "nosotros": "https://interview.iqissmexico.com/about-us",
    "about-us": "https://interview.iqissmexico.com/about-us",
    
    "terminos": "https://interview.iqissmexico.com/terms",
    "terms": "https://interview.iqissmexico.com/terms",
    
    "privacidad": "https://interview.iqissmexico.com/privacy",
    "privacy": "https://interview.iqissmexico.com/privacy",

    "perfil_candidato": "https://interview.iqissmexico.com/candidate/profile",
    "subir_cv": "https://interview.iqissmexico.com/candidate/profile",
    
    "nueva_vacante": "https://interview.iqissmexico.com/interviewer/profiles/new",
    "crear_vacante": "https://interview.iqissmexico.com/interviewer/profiles/new",
}

@tool
def obtener_url_portal(destino: str) -> str:
    """
    Obtiene los enlaces y URLs oficiales de la plataforma web de interviewAI (IQISSMexico).
    Úsala para dar la URL exacta cuando el usuario pregunte cómo acceder al portal,
    cómo registrarse/crear una cuenta en la web, cómo iniciar sesión, ver avisos legales o sobre la empresa,
    o rutas específicas como el perfil del candidato o creación de vacantes.
    
    Parámetro:
      - destino: El nombre de la sección o acción deseada. Debe ser uno de los siguientes valores:
                 'inicio' (página principal del portal)
                 'login' (iniciar sesión / entrar a la cuenta)
                 'registro' (crear una cuenta nueva o registrarse en la web)
                 'nosotros' (sobre la empresa, información de IQISSMexico)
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
