import logging
import os

from src.services.transcription.base import BaseTranscriber
from src.services.transcription.gemini_api import GeminiAPITranscriber
from src.services.transcription.local_whisper import LocalWhisperTranscriber

logger = logging.getLogger(__name__)

def get_transcriber() -> BaseTranscriber:
    """
    Factory function to retrieve the configured transcriber instance.
    Defaults to GeminiAPITranscriber unless TRANSCRIBER_TYPE is set to 'local_whisper'.
    """
    transcriber_type = os.getenv("TRANSCRIBER_TYPE", "gemini_api").lower().strip()
    
    if transcriber_type == "local_whisper":
        logger.info("Instantiating LocalWhisperTranscriber driver.")
        return LocalWhisperTranscriber()
    
    # Default to GeminiAPITranscriber
    logger.info("Instantiating GeminiAPITranscriber driver.")
    return GeminiAPITranscriber()
