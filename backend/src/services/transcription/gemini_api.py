import logging
import os

from google import genai
from google.genai import types

from src.services.transcription.base import BaseTranscriber

logger = logging.getLogger(__name__)

class GeminiAPITranscriber(BaseTranscriber):
    def transcribe(self, audio_path: str) -> str:
        """
        Transcribes the audio file by reading it and sending it to Gemini API.
        """
        if not os.path.exists(audio_path):
            logger.error(f"Audio file not found: {audio_path}")
            return ""

        # 1. Retrieve the GEMINI_API_KEY from environment variables
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            logger.error("GEMINI_API_KEY environment variable is not set")
            return ""

        # Determine mime type from extension
        mime_type = "audio/webm"
        if audio_path.endswith(".mp3") or audio_path.endswith(".mpeg"):
            mime_type = "audio/mp3"
        elif audio_path.endswith(".wav"):
            mime_type = "audio/wav"

        try:
            with open(audio_path, "rb") as f:
                audio_bytes = f.read()

            client = genai.Client(api_key=api_key)
            part = types.Part.from_bytes(
                data=audio_bytes,
                mime_type=mime_type
            )
            
            prompt = (
                "Transcribe this audio precisely. Return ONLY the transcription text, nothing else. "
                "Do not add any preamble, conversational text, formatting, or commentary. "
                "If the audio contains no speech or only noise/silence, return an empty string."
            )
            
            model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            logger.info(f"Sending audio transcription to Gemini API from path: {audio_path} using model {model_name}")
            response = client.models.generate_content(
                model=model_name,
                contents=[part, prompt]
            )
            
            transcription = response.text.strip() if response.text else ""
            logger.info(f"Gemini API transcription complete. Result length: {len(transcription)}")
            return transcription
            
        except Exception as e:
            logger.error(f"Gemini API transcription failed: {str(e)}")
            return ""

    def transcribe_bytes(self, audio_bytes: bytes, mime_type: str = "audio/webm") -> str:
        """
        Transcribes the raw audio bytes directly via Gemini API inline data.
        """
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            logger.error("GEMINI_API_KEY environment variable is not set")
            return ""

        try:
            client = genai.Client(api_key=api_key)
            part = types.Part.from_bytes(
                data=audio_bytes,
                mime_type=mime_type
            )
            
            prompt = (
                "Transcribe this audio precisely. Return ONLY the transcription text, nothing else. "
                "Do not add any preamble, conversational text, formatting, or commentary. "
                "If the audio contains no speech or only noise/silence, return an empty string."
            )
            
            model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            logger.info(f"Sending audio bytes directly to Gemini API for transcription using model {model_name}...")
            response = client.models.generate_content(
                model=model_name,
                contents=[part, prompt]
            )
            
            transcription = response.text.strip() if response.text else ""
            logger.info(f"Gemini API bytes transcription complete. Result length: {len(transcription)}")
            return transcription
            
        except Exception as e:
            logger.error(f"Gemini API bytes transcription failed: {str(e)}")
            return ""
