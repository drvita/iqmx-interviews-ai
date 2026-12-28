import logging
import os

from src.services.transcription.base import BaseTranscriber

logger = logging.getLogger(__name__)

class LocalWhisperTranscriber(BaseTranscriber):
    def transcribe(self, audio_path: str) -> str:
        """
        Transcribes the audio using local whisper libraries (faster-whisper or whisper).
        Fails back dynamically to GeminiAPITranscriber if local libraries are not installed.
        """
        if not os.path.exists(audio_path):
            logger.error(f"Audio file not found: {audio_path}")
            return ""

        # Try faster-whisper first (optimized CTranslate2 backend, very fast and low CPU)
        try:
            from faster_whisper import WhisperModel
            logger.info("Initializing faster-whisper model for local transcription...")
            # Using 'base' model for speed/accuracy balance. Runs on CPU.
            model = WhisperModel("base", device="cpu", compute_type="int8")
            logger.info(f"Transcribing {audio_path} using faster-whisper...")
            segments, info = model.transcribe(audio_path, beam_size=5)
            transcription = "".join([segment.text for segment in segments]).strip()
            logger.info("Local faster-whisper transcription complete.")
            return transcription
        except ImportError:
            logger.info("faster-whisper is not installed. Trying openai-whisper...")
        except Exception as e:
            logger.error(f"faster-whisper transcription failed: {str(e)}. Trying openai-whisper...")

        # Try openai-whisper as second local option
        try:
            import whisper
            logger.info("Initializing openai-whisper model for local transcription...")
            model = whisper.load_model("base", device="cpu")
            logger.info(f"Transcribing {audio_path} using openai-whisper...")
            result = model.transcribe(audio_path)
            transcription = result.get("text", "").strip()
            logger.info("Local openai-whisper transcription complete.")
            return transcription
        except ImportError:
            logger.warning("Local whisper libraries are not installed. Falling back to Gemini API for transcription.")
        except Exception as e:
            logger.error(f"openai-whisper transcription failed: {str(e)}. Falling back to Gemini API.")

        # Fallback to GeminiAPITranscriber
        try:
            from src.services.transcription.gemini_api import GeminiAPITranscriber
            fallback_transcriber = GeminiAPITranscriber()
            return fallback_transcriber.transcribe(audio_path)
        except Exception as e:
            logger.critical(f"Transcription fallback to Gemini API failed: {str(e)}")
            return ""
