from abc import ABC, abstractmethod


class BaseTranscriber(ABC):
    """
    Base abstract class representing a transcription engine.
    """
    @abstractmethod
    def transcribe(self, audio_path: str) -> str:
        """
        Transcribes the audio file at the given physical path and returns the text.
        """
        pass

    def transcribe_bytes(self, audio_bytes: bytes, mime_type: str = "audio/webm") -> str:
        """
        Transcribes the raw audio bytes and returns the text.
        By default, writes to a temporary file and calls transcribe.
        """
        import os
        import tempfile
        ext = ".webm"
        if "wav" in mime_type:
            ext = ".wav"
        elif "mp3" in mime_type or "mpeg" in mime_type:
            ext = ".mp3"
            
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name
            
        try:
            return self.transcribe(tmp_path)
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
