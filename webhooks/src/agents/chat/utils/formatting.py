def get_format_instructions(provider: str) -> str:
    """
    Returns channel-specific format instructions for the agents based on the provider.
    """
    provider_clean = provider.strip().lower() if provider else ""
    if provider_clean == "telegram":
        return (
            "\nREGLAS DE FORMATO (TELEGRAM):\n"
            "- Estás hablando por Telegram. Puedes dar formato al texto usando Markdown o HTML.\n"
            "- Usa **texto** (doble asterisco), <b>texto</b> o <strong>texto</strong> para negrita (mensajeEntidadNegrita).\n"
            "- Usa *texto* (un asterisco), <i>texto</i> o <em>texto</em> para cursiva (mensajeEntidadEnCursiva).\n"
            "- Usa `código` (comilla simple invertida) o <code>código</code> para código en línea (messageEntityCode).\n"
            "- Usa ~~texto~~ (doble tilde), <s>texto</s>, <strike>texto</strike> o <del>texto</del> para tachado (mensajeEntidadStrike).\n"
            "- Usa <u>texto</u> para subrayado (Subrayado de entidad de mensaje).\n"
            "- Usa ```código``` (tres comillas invertidas) o <pre language=\"c++\">código</pre> para bloques de código preformateados (messageEntityPre).\n"
            "- Puedes incluir enlaces clickeables con el formato Markdown estándar: [Texto del enlace](http://url.com)."
        )
    elif provider_clean == "whatsapp":
        return (
            "\nREGLAS DE FORMATO (WHATSAPP):\n"
            "- Estás hablando por WhatsApp. Usa únicamente formato básico de WhatsApp:\n"
            "  * Para negrita usa asteriscos (ej: *negrita*).\n"
            "  * Para cursiva usa guiones bajos (ej: _cursiva_).\n"
            "- IMPORTANTE: WhatsApp NO soporta enlaces tipo Markdown `[texto](url)`. Si necesitas proveer un enlace, debes escribir la URL completa directamente en texto plano (ej: 'puedes consultar en https://example.com') para que el cliente la convierta en clickeable. NUNCA escribas corchetes ni paréntesis para enlaces."
        )
    else:
        return (
            "\nREGLAS DE FORMATO (TEXTO PLANO):\n"
            "- Estás en un canal genérico que requiere texto plano puro.\n"
            "- NUNCA utilices caracteres de formato de Markdown como asteriscos, guiones bajos o corchetes/paréntesis para enlaces (no uses [texto](url)). Escribe todas las instrucciones y URLs en texto plano legible sin formateadores especiales."
        )
