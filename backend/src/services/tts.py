import base64
import re

import edge_tts


async def synthesize_text_to_base64(text: str, voice: str = "es-MX-JorgeNeural") -> str:
    """
    Sintetiza texto en audio usando edge-tts y retorna una cadena base64.
    """
    communicate = edge_tts.Communicate(text, voice)
    audio_bytes = b""
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_bytes += chunk["data"]
    return base64.b64encode(audio_bytes).decode("utf-8")


def extract_sentences(text_buffer: str) -> tuple[list[str], str]:
    """
    Parsea un buffer de texto acumulado y extrae oraciones completas
    basándose en signos de puntuación (.?!:\n).
    Retorna la lista de oraciones completas y el remanente del texto.
    """
    parts = re.split(r'([.?!:\n]+)', text_buffer)
    sentences = []
    if len(parts) > 1:
        for i in range(0, len(parts) - 1, 2):
            sentence = parts[i] + parts[i+1]
            if sentence.strip():
                sentences.append(sentence.strip())
        remainder = parts[-1]
    else:
        remainder = text_buffer
    return sentences, remainder
