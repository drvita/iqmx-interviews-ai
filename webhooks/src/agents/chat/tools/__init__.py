from .buscar_vacantes import buscar_vacantes
from .completar_perfil import completar_perfil
from .consultar_informacion_empresa import consultar_informacion_empresa
from .generar_url_acceso import generar_url_acceso
from .listar_vacantes_entrevistador import listar_vacantes_entrevistador
from .obtener_notificaciones import obtener_notificaciones
from .obtener_url_portal import obtener_url_portal
from .registrarse_candidato import registrarse_candidato
from .registrarse_entrevistador import registrarse_entrevistador
from .vincular_cuenta_admin import vincular_cuenta_admin
from .vincular_cuenta_existente import vincular_cuenta_existente

tools_list = [
    registrarse_candidato,
    registrarse_entrevistador,
    completar_perfil,
    buscar_vacantes,
    obtener_notificaciones,
    consultar_informacion_empresa,
    obtener_url_portal,
    generar_url_acceso,
    vincular_cuenta_existente,
    vincular_cuenta_admin,
    listar_vacantes_entrevistador
]

__all__ = [
    "registrarse_candidato",
    "registrarse_entrevistador",
    "completar_perfil",
    "buscar_vacantes",
    "obtener_notificaciones",
    "consultar_informacion_empresa",
    "obtener_url_portal",
    "generar_url_acceso",
    "vincular_cuenta_existente",
    "vincular_cuenta_admin",
    "listar_vacantes_entrevistador",
    "tools_list"
]

