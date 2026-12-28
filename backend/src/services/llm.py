import json
import logging
import os
import re

from google import genai
from google.genai import types
from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import BaseModel, Field

from src.db.session import SessionLocal
from src.models.candidate_cv import CandidateCV
from src.services.storage import get_storage_service

logger = logging.getLogger(__name__)
api_key = os.getenv("GEMINI_API_KEY")


def is_mock_llm() -> bool:
    """Returns True when LLM_PROVIDER is set to 'mock' for quota-free tests."""
    return os.getenv("LLM_PROVIDER", "gemini").strip().lower() == "mock"


class LLMResponse(BaseModel):
    next_question: str = Field(description="The next question to ask the candidate")
    is_closed: bool = Field(description="Whether the interview is finished or closed")

class CVScreeningResult(BaseModel):
    is_suitable: bool = Field(description="Whether the candidate's CV is suitable for the job profile")
    reason: str = Field(description="Brief explanation of why the candidate is suitable or not")

def generate_next_question(
    system_prompt: str,
    history_messages: list[tuple[str, str]],
    user_message: str
) -> LLMResponse:
    """
    Calls Google AI Studio using the gemma-4-26b-a4b-it model and parses
    the response into a structured JSON/Pydantic format.
    """
    if is_mock_llm():
        return LLMResponse(
            next_question="[mock-llm] ¿Puedes contarme más sobre tu experiencia técnica relevante?",
            is_closed=False,
        )
    # Diagnostic logging when not in production
    is_prod = os.getenv("APP_ENV", "development") == "production"
    # 1. Retrieve the GEMINI_API_KEY from environment variables
    api_key = os.getenv("GEMINI_API_KEY")
    # 2. Get the model name (defaulting to gemma-4-26b-a4b-it)
    model_name = os.getenv("GEMINI_MODEL", "gemma-4-26b-a4b-it")
    
    # 3. Initialize the Google Generative AI Chat Model
    llm = ChatGoogleGenerativeAI(
        model=model_name,
        google_api_key=api_key,
        temperature=0.3
    )
    
    # 4. Use structured output to force return format matching Pydantic class
    structured_llm = llm.with_structured_output(LLMResponse, method="json_mode")
    
    # Add JSON schema instructions to ensure the model output is reliably parsed
    json_instructions = (
        "\n\nYou MUST return the output as a valid JSON object matching this schema:\n"
        "{\n"
        '  "next_question": "string containing the next question to ask the candidate",\n'
        '  "is_closed": boolean indicating if the interview is finished or closed\n'
        "}"
    )
    full_system_prompt = system_prompt + json_instructions
    
    # 5. Format prompt with system context, history list, and latest input
    messages = [("system", full_system_prompt)]
    
    for role, content in history_messages:
        messages.append((role, content))
        
    messages.append(("human", user_message))
    
    
    if not is_prod:
        history_str = "\n".join([f"  [{idx}] {r.upper()}: {c}" for idx, (r, c) in enumerate(history_messages)])
        diagnostic_msg = (
            "\n" + "="*80 + "\n"
            " [LLM CALL DIAGNOSTICS] SENDING PROMPT TO GOOGLE STUDIO\n"
            + "="*80 + "\n"
            f"Model: {model_name}\n"
            f"Temperature: {llm.temperature}\n"
            + "-"*80 + "\n"
            f"System Prompt:\n{full_system_prompt}\n"
            + "-"*80 + "\n"
            f"History messages in this turn:\n{history_str}\n"
            + "-"*80 + "\n"
            f"Latest User Message:\n{user_message}\n"
            + "="*80 + "\n"
        )
        logger.info(diagnostic_msg)

    # Invoke LLM
    response = structured_llm.invoke(messages)
    
    if not is_prod:
        diagnostic_res = (
            "\n" + "="*80 + "\n"
            " [LLM RESPONSE DIAGNOSTICS] RECEIVED FROM GOOGLE STUDIO\n"
            + "="*80 + "\n"
            f"Next Question:\n{response.next_question}\n"
            f"Is Closed: {response.is_closed}\n"
            + "="*80 + "\n"
        )
        logger.info(diagnostic_res)
        
    return response


def transcribe_audio_from_bytes(audio_bytes: bytes, mime_type: str = "audio/webm") -> str:
    """
    Transcribes audio bytes using gemini-2.0-flash via the google-genai SDK.
    """
    if is_mock_llm():
        return "[mock-llm] Transcripción simulada."
    # 1. Retrieve the GEMINI_API_KEY from environment variables
    api_key = os.getenv("GEMINI_API_KEY")
    
    client = genai.Client(api_key=api_key)
    
    # 3. Create the Part object containing the audio bytes
    part = types.Part.from_bytes(
        data=audio_bytes,
        mime_type=mime_type
    )
    
    # 4. Prompt the model to transcribe the audio precisely
    prompt = (
        "Transcribe this audio precisely. Return ONLY the transcription text, nothing else. "
        "Do not add any preamble, conversational text, formatting, or commentary. "
        "If the audio contains no speech or only noise/silence, return an empty string."
    )
    
    is_prod = os.getenv("APP_ENV", "development") == "production"
    if not is_prod:
        logger.info(f"Sending audio transcription request to Gemini (bytes size: {len(audio_bytes)})")

    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents=[part, prompt]
    )
    
    transcription = response.text.strip() if response.text else ""
    
    if not is_prod:
        logger.info(f"Received transcription from Gemini: '{transcription}'")
        
    return transcription


def get_chunk_text(chunk_content) -> str:
    """
    Safely extracts string content from chunk.content which can be a string or a list of parts.
    """
    if isinstance(chunk_content, str):
        return chunk_content
    if isinstance(chunk_content, list):
        parts = []
        for p in chunk_content:
            if isinstance(p, str):
                parts.append(p)
            elif isinstance(p, dict) and "text" in p:
                parts.append(p["text"])
            elif hasattr(p, "text"):
                parts.append(p.text)
        return "".join(parts)
    return ""


async def stream_next_question(
    system_prompt: str,
    history_messages: list[tuple[str, str]],
    user_message: str
):
    """
    Calls Google AI Studio using the ChatGoogleGenerativeAI model in streaming mode,
    yielding chunks of text as they arrive from the model.
    """
    if is_mock_llm():
        yield "[mock-llm] Pregunta simulada en streaming."
        return
    is_prod = os.getenv("APP_ENV", "development") == "production"
    api_key = os.getenv("GEMINI_API_KEY")
    model_name = os.getenv("GEMINI_MODEL", "gemma-4-26b-a4b-it")
    
    llm = ChatGoogleGenerativeAI(
        model=model_name,
        google_api_key=api_key,
        temperature=0.3
    )
    
    messages = [("system", system_prompt)]
    for role, content in history_messages:
        messages.append((role, content))
    messages.append(("human", user_message))
    
    if not is_prod:
        history_str = "\n".join([f"  [{idx}] {r.upper()}: {c}" for idx, (r, c) in enumerate(history_messages)])
        diagnostic_msg = (
            "\n" + "="*80 + "\n"
            " [LLM STREAM CALL DIAGNOSTICS] SENDING PROMPT TO GOOGLE STUDIO (STREAMING MODE)\n"
            + "="*80 + "\n"
            f"Model: {model_name}\n"
            + "-"*80 + "\n"
            f"System Prompt:\n{system_prompt}\n"
            + "-"*80 + "\n"
            f"History messages:\n{history_str}\n"
            + "-"*80 + "\n"
            f"Latest User Message:\n{user_message}\n"
            + "="*85 + "\n"
        )
        logger.info(diagnostic_msg)
        
    async for chunk in llm.astream(messages):
        yield get_chunk_text(chunk.content)


async def stream_multimodal_response(
    system_prompt: str,
    history_messages: list[tuple[str, str]],
    user_audio_bytes: bytes,
    mime_type: str = "audio/webm",
    voice_name: str = "Puck"
):
    """
    Calls Gemini 2.0 Flash in streaming mode, sending the user audio bytes and history,
    requesting both TEXT and AUDIO modalities in return.
    Yields tuple of (text_chunk, audio_chunk_bytes).
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        logger.error("GEMINI_API_KEY environment variable is not set")
        yield "", b""
        return

    client = genai.Client(api_key=api_key)

    # Clean system prompt from instructions contradicting audio output modality (e.g. "plain text only")
    cleaned_prompt = system_prompt
    cleaned_prompt = re.sub(r'(?i).*output\s+must\s+be\s+strictly\s+plain\s+text.*', '', cleaned_prompt)
    cleaned_prompt = re.sub(r'(?i).*strictly\s+plain\s+text.*', '', cleaned_prompt)
    cleaned_prompt = re.sub(r'(?i).*only\s+text.*', '', cleaned_prompt)
    cleaned_prompt = re.sub(r'(?i).*plain\s+text\s+only.*', '', cleaned_prompt)
    cleaned_prompt = "\n".join([line for line in cleaned_prompt.split("\n") if line.strip()])

    # 1. Build contents list with chat history mapped to correct roles ("user", "model")
    # We will inject the system prompt into the first user message since system_instruction is not supported for gemini-3.1-flash-tts-preview.
    contents = []
    first_user_injected = False

    for role, text in history_messages:
        # Skip empty messages or metadata-only
        if not text or not text.strip():
            continue
        gemini_role = "user" if role in ("human", "user") else "model"
        
        # Inject system prompt into the first USER role message
        if not first_user_injected and gemini_role == "user":
            text = f"[INSTRUCCIONES DE LA ENTREVISTA]:\n{cleaned_prompt}\n\n[MENSAJE DEL CANDIDATO]:\n{text}"
            first_user_injected = True
            
        contents.append(
            types.Content(
                role=gemini_role,
                parts=[types.Part.from_text(text=text)]
            )
        )

    # 2. Append the current human audio input
    if user_audio_bytes and len(user_audio_bytes) > 0:
        user_parts = []
        if not first_user_injected:
            # If system prompt hasn't been injected in the history, inject it here
            user_parts.append(types.Part.from_text(text=f"[INSTRUCCIONES DE LA ENTREVISTA]:\n{cleaned_prompt}"))
            first_user_injected = True
        user_parts.append(
            types.Part.from_bytes(
                data=user_audio_bytes,
                mime_type=mime_type
            )
        )
        contents.append(
            types.Content(
                role="user",
                parts=user_parts
            )
        )
    else:
        # Fallback to text start if no audio is provided
        text_prompt = "Inicia la entrevista con una bienvenida breve y tu primera pregunta."
        if not first_user_injected:
            text_prompt = f"[INSTRUCCIONES DE LA ENTREVISTA]:\n{cleaned_prompt}\n\n[PETICIÓN]:\n{text_prompt}"
            first_user_injected = True
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=text_prompt)]
            )
        )

    # 3. Configure multimodal generation config
    # We request TEXT and AUDIO modalities, and configure speech settings
    # Note: system_instruction is removed as it's not supported by this preview model
    config = types.GenerateContentConfig(
        response_modalities=["TEXT", "AUDIO"],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                    voice_name=voice_name
                )
            )
        ),
        temperature=0.3,
    )

    is_prod = os.getenv("APP_ENV", "development") == "production"
    if not is_prod:
        logger.info(f"Initiating multimodal stream with Gemini 3.1 Flash. Voice: {voice_name}")
        logger.info(f"Diagnostics: contents size = {len(contents)}")
        for idx, item in enumerate(contents):
            logger.info(f"  Content {idx}: role={item.role}, parts_len={len(item.parts) if item.parts else 0}")
            if item.parts:
                for p_idx, p in enumerate(item.parts):
                    if hasattr(p, 'text') and p.text:
                        logger.info(f"    Part {p_idx} TEXT (first 100 chars): '{p.text[:100]}'")
                    elif hasattr(p, 'inline_data') and p.inline_data:
                        logger.info(f"    Part {p_idx} INLINE_DATA mimetype={p.inline_data.mime_type} length={len(p.inline_data.data) if p.inline_data.data else 0}")
                    else:
                        logger.info(f"    Part {p_idx} unknown type: {type(p)}")

    try:
        # Use client.aio for async calls
        async for chunk in await client.aio.models.generate_content_stream(
            model="gemini-3.1-flash-tts-preview",
            contents=contents,
            config=config
        ):
            text_chunk = chunk.text or ""
            
            # Extract audio bytes if present in the candidates parts
            audio_chunk = b""
            if chunk.candidates and chunk.candidates[0].content and chunk.candidates[0].content.parts:
                for part in chunk.candidates[0].content.parts:
                    if part.inline_data and part.inline_data.data:
                        audio_chunk += part.inline_data.data

            yield text_chunk, audio_chunk

    except Exception as e:
        err_msg = str(e)
        if "does not support the requested response modalities" in err_msg or "INVALID_ARGUMENT" in err_msg:
            logger.warning(
                f"La API de Gemini rechazó la modalidad de audio ({err_msg}). "
                "Realizando fallback automático a modo SOLO TEXTO..."
            )
            # Configure config for text only
            config.response_modalities = ["TEXT"]
            config.speech_config = None
            try:
                async for chunk in await client.aio.models.generate_content_stream(
                    model="gemini-3.1-flash-tts-preview",
                    contents=contents,
                    config=config
                ):
                    text_chunk = chunk.text or ""
                    yield text_chunk, b""
                return
            except Exception:
                logger.exception("Error durante el fallback de solo texto en Gemini")
                yield text_chunk, audio_chunk

    except Exception:
        logger.exception("Error during Gemini multimodal streaming session")
        yield "", b""


def generate_cv_summary(pdf_bytes: bytes) -> str:
    """
    Sends the PDF bytes directly to Gemini to generate a candidate profile summary in English.
    Extracts a standardized, structured profile format specifically for semantic embedding.
    """
    if is_mock_llm():
        return (
            "Role Title: Software Engineer\n"
            "Core Skills: Python, FastAPI, SQL\n"
            "Experience Level: Mid\n"
            "Core Competencies: API design, backend architecture\n"
            "Languages: English, Spanish"
        )
    client = genai.Client(api_key=api_key)
    
    part = types.Part.from_bytes(
        data=pdf_bytes,
        mime_type="application/pdf"
    )
    
    prompt = (
        "Analyze this CV (Resume) and extract a standardized, structured profile format in English. "
        "Do not include the candidate's name, email, phone, or other personal contact info.\n\n"
        "Format the output EXACTLY like this template:\n"
        "Role Title: <Clean professional title, e.g. Backend Developer, Administrative Assistant>\n"
        "Core Skills: <Comma-separated list of technical tools, programming languages, or specific hard skills>\n"
        "Experience Level: <Junior, Mid, Senior, Lead, or Executive>\n"
        "Core Competencies: <Top 3-5 core functional competencies, e.g., API design, hotel operations, project management>\n"
        "Languages: <Languages spoken, e.g., English, Spanish>"
    )
    
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    
    response = client.models.generate_content(
        model=model_name,
        contents=[part, prompt]
    )
    
    return response.text.strip() if response.text else "No summary available."


def generate_job_profile_summary_for_matching(title: str, description: str | None) -> str:
    """
    Analyzes the job profile title and description and extracts a standardized, structured profile format in English.
    """
    if is_mock_llm():
        return (
            f"Role Title: {title}\n"
            "Core Skills: Python, FastAPI\n"
            "Experience Level: Mid\n"
            "Core Competencies: Software engineering\n"
            "Languages: English, Spanish"
        )
    client = genai.Client(api_key=api_key)
    
    job_info = f"Job Title: {title}"
    if description:
        job_info += f"\nJob Description: {description}"
        
    prompt = (
        "Extract the core requirements of this job position in a standardized, clean format in English. "
        "Remove all company introductions, benefit packages, work hours/schedules, and boilerplate text.\n\n"
        "Format the output EXACTLY like this template (use identical labels to align with candidate profiles):\n"
        "Role Title: <Expected job title, e.g. Backend Developer, Administrative Assistant>\n"
        "Core Skills: <Comma-separated list of required technical tools, programming languages, or hard skills>\n"
        "Experience Level: <Expected level, e.g., Junior, Mid, Senior, Lead, or Executive>\n"
        "Core Competencies: <Top 3-5 core functions or key responsibilities of the role>\n"
        "Languages: <Required languages, e.g., English, Spanish>"
    )
    
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    
    response = client.models.generate_content(
        model=model_name,
        contents=[job_info, prompt]
    )
    
    return response.text.strip() if response.text else f"Role Title: {title}\nCore Skills: None\nExperience Level: Any\nCore Competencies: None\nLanguages: Any"


def clean_markdown_for_embedding(text: str) -> str:
    """
    Strips markdown symbols to get a clean text representation.
    """
    if not text:
        return ""
    # Remove code blocks
    text = re.sub(r"```[\s\S]*?```", "", text)
    # Remove inline code (backticks)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    # Remove bold/italic (stars, underscores)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"\*([^*]+)\*", r"\1", text)
    text = re.sub(r"__([^_]+)__", r"\1", text)
    text = re.sub(r"_([^_]+)_", r"\1", text)
    # Remove headers (e.g., # Header)
    text = re.sub(r"^\s*#+\s+", "", text, flags=re.MULTILINE)
    # Remove links [text](url) -> text
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    # Remove images ! [text](url) -> ""
    text = re.sub(r"!\[([^\]]*)\]\([^)]+\)", "", text)
    # Remove horizontal rules
    text = re.sub(r"^\s*[-*_]{3,}\s*$", "", text, flags=re.MULTILINE)
    # Remove list indicators (e.g. - *, +, 1., 2.)
    text = re.sub(r"^\s*[-*+]\s+", "", text, flags=re.MULTILINE)
    text = re.sub(r"^\s*\d+\.\s+", "", text, flags=re.MULTILINE)
    # Normalize whitespaces
    text = re.sub(r"\n+", "\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def generate_text_embedding(text: str) -> list[float]:
    """
    Generates a 768-dimensional text embedding using Gemini's gemini-embedding-001 model.
    """
    if not text or not text.strip():
        return [0.0] * 768

    if is_mock_llm():
        return [0.0] * 768
    
    api_key = os.getenv("GEMINI_API_KEY")
    client = genai.Client(api_key=api_key)
    
    response = client.models.embed_content(
        model="gemini-embedding-001",
        contents=text,
        config=types.EmbedContentConfig(output_dimensionality=768)
    )
    
    if response and response.embeddings:
        vals = response.embeddings[0].values
        if not isinstance(vals, list):
            # Fallback for mocked clients in unit tests
            return [0.0] * 768
        return vals
    
    raise ValueError("Failed to generate embedding from Gemini API.")


def validate_and_score_cv(
    pdf_bytes: bytes,
    candidate_name: str,
    candidate_email: str,
    candidate_phone: str | None,
    preferred_language: str = "es"
) -> dict:
    """
    Validates if the CV belongs to the candidate (checks candidate_name, candidate_email, candidate_phone)
    and scores the CV quality (0-100). Feedback will be written in the specified preferred_language.
    """
    if is_mock_llm():
        return {
            "is_valid": True,
            "score": 85.0,
            "validation_notes": "[mock-llm] Validación simulada exitosa.",
        }
    client = genai.Client(api_key=api_key)

    pdf_part = types.Part.from_bytes(
        data=pdf_bytes,
        mime_type="application/pdf"
    )

    prompt = (
        "You are an expert HR assistant. Your task is to perform two actions: validate the candidate's CV, and score its content quality.\n\n"
        "=== CANDIDATE INFORMATION TO VERIFY ===\n"
        f"Registered Name: {candidate_name}\n"
        f"Registered Email: {candidate_email}\n"
        f"Registered Phone: {candidate_phone or 'Not provided'}\n\n"
        "=== VALIDATION RULES ===\n"
        "1. Name Match: Verify if the name in the CV matches the Registered Name. "
        "It does not need to be an exact string match, but must represent the same person. "
        "For example, 'Juan Hernandez' matches 'Juan Miguel Hernandez Cabrera' (Valid). "
        "However, 'Juan Hernandez' does NOT match 'Araceli Gonzalez' (Invalid).\n"
        "2. Contact Info: Verify if the CV contains at least one method of contact (email or phone number).\n"
        "The CV is considered valid (is_valid = true) ONLY if BOTH rules are met. Otherwise, is_valid = false.\n\n"
        "=== SCORING CRITERIA ===\n"
        "Provide a score from 0 to 100 representing the general quality of the CV (completeness, layout/structure, grammar, clarity, professional experience description).\n\n"
        "=== NOTES ===\n"
        f"Write constructive feedback in the candidate's preferred language: '{preferred_language}' (e.g. 'es' for Spanish, 'en' for English, etc.) explaining the validation result. "
        "If is_valid is false, explain clearly why. If it is valid, provide a brief summary of the strengths of the CV.\n\n"
        "Return your response as a JSON object with exactly these fields:\n"
        "{\n"
        '  "is_valid": true/false,\n'
        '  "score": 0 to 100,\n'
        f'  "validation_notes": "Feedback in \'{preferred_language}\'"\n'
        "}"
    )

    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    is_prod = os.getenv("APP_ENV", "development") == "production"
    if not is_prod:
        logger.info(f"[CV Validation] Initiating validation for candidate: {candidate_name}")

    response = client.models.generate_content(
        model=model_name,
        contents=[pdf_part, prompt]
    )

    raw_text = response.text.strip() if response.text else ""

    if not is_prod:
        logger.info(f"[CV Validation] Raw LLM response: {raw_text}")

    # Parse JSON from response (handle markdown code blocks)
    json_text = raw_text
    if "```" in json_text:
        match = re.search(r'```(?:json)?\s*\n?(.*?)\n?```', json_text, re.DOTALL)
        if match:
            json_text = match.group(1).strip()

    try:
        parsed = json.loads(json_text)
        return {
            "is_valid": bool(parsed.get("is_valid", False)),
            "score": float(parsed.get("score", 0.0)),
            "validation_notes": str(parsed.get("validation_notes", "No se generó retroalimentación."))
        }
    except Exception as e:
        logger.warning(f"[CV Validation] Failed to parse LLM validation response: {e}. Raw: {raw_text}")
        return {
            "is_valid": True,
            "score": 70.0,
            "validation_notes": "El currículum fue cargado exitosamente, pero no se pudo completar el análisis detallado automáticamente."
        }


def process_cv_summary_background(cv_id: int, file_path: str):
    """
    FastAPI BackgroundTask worker to parse CV PDF, save summary, and save embedding to database.
    Also validates name/contact details and scores the CV, then sends notification email.
    """
    logger.info(f"Starting background CV processing for CV ID: {cv_id}")
    db = SessionLocal()
    try:
        storage_service = get_storage_service()
        try:
            pdf_bytes = storage_service.read_file(file_path)
        except Exception as e:
            logger.error(f"CV file not found or failed to read at {file_path}: {e}")
            return
            
        summary = generate_cv_summary(pdf_bytes)
        
        # Generate embedding for the summary
        cleaned_summary = clean_markdown_for_embedding(summary)
        embedding = None
        try:
            embedding = generate_text_embedding(cleaned_summary)
        except Exception as emb_err:
            logger.error(f"Error generating embedding for CV ID {cv_id}: {emb_err}")
        
        cv = db.query(CandidateCV).filter(CandidateCV.id == cv_id).first()
        if cv:
            cv.summary = summary
            if embedding:
                cv.embedding = embedding
            
            # Validation and Scoring
            try:
                candidate = cv.candidate
                if candidate:
                    pref_lang = "es"
                    if candidate.profile and candidate.profile.preferred_language:
                        pref_lang = candidate.profile.preferred_language

                    val_result = validate_and_score_cv(
                        pdf_bytes=pdf_bytes,
                        candidate_name=candidate.full_name,
                        candidate_email=candidate.email,
                        candidate_phone=candidate.phone,
                        preferred_language=pref_lang
                    )
                    cv.is_valid = val_result["is_valid"]
                    cv.score = val_result["score"]
                    cv.validation_notes = val_result["validation_notes"]
                    
                    # Send Email Notification
                    from src.lib.mailer import MailtrapMailer
                    mailer = MailtrapMailer()
                    mailer.send_cv_validation_email(
                        to_email=candidate.email,
                        full_name=candidate.full_name,
                        cv_title=cv.title,
                        is_valid=cv.is_valid,
                        score=cv.score,
                        validation_notes=cv.validation_notes,
                        preferred_language=pref_lang
                    )
                    logger.info(f"CV ID {cv_id} validated. Valid: {cv.is_valid}, Score: {cv.score}, Lang: {pref_lang}")
                else:
                    logger.warning(f"No candidate user associated with CV ID {cv_id}. Skipping validation.")
            except Exception as val_err:
                logger.error(f"Error validating and scoring CV ID {cv_id}: {val_err}")

            db.commit()
            logger.info(f"Successfully updated summary, validation and embedding for CV ID {cv_id}")
    except Exception as e:
        logger.exception(f"Error processing CV ID {cv_id} summary/embedding in background: {e}")
    finally:
        db.close()


def process_job_profile_embedding_background(job_profile_id: int):
    """
    FastAPI BackgroundTask worker to compute and update the job profile embedding.
    """
    logger.info(f"Starting background JobProfile embedding generation for ID: {job_profile_id}")
    from src.models.job_profile import JobProfile
    
    db = SessionLocal()
    try:
        job_profile = db.query(JobProfile).filter(JobProfile.id == job_profile_id).first()
        if not job_profile:
            logger.error(f"JobProfile not found for ID: {job_profile_id}")
            return
            
        # Extract standardized profile for matching
        matching_text = generate_job_profile_summary_for_matching(job_profile.title, job_profile.description)
        cleaned_text = clean_markdown_for_embedding(matching_text)
        
        if cleaned_text:
            embedding = generate_text_embedding(cleaned_text)
            job_profile.embedding = embedding
            db.commit()
            logger.info(f"Successfully updated embedding for JobProfile ID {job_profile_id}")
        else:
            logger.warning(f"No text to embed for JobProfile ID {job_profile_id}")
    except Exception as e:
        logger.exception(f"Error generating embedding for JobProfile ID {job_profile_id}: {e}")
    finally:
        db.close()


def screen_cv_for_job(pdf_bytes: bytes, job_title: str, job_description: str | None) -> CVScreeningResult:
    """
    Evaluates whether a candidate's CV (full PDF) is a good fit for the given job profile.
    Uses Gemini to analyze the CV against the job requirements.
    Returns a CVScreeningResult with is_suitable and reason.
    """
    if is_mock_llm():
        return CVScreeningResult(
            is_suitable=True,
            reason="[mock-llm] Perfil compatible en modo de prueba.",
        )
    client = genai.Client(api_key=api_key)

    pdf_part = types.Part.from_bytes(
        data=pdf_bytes,
        mime_type="application/pdf"
    )

    job_info = f"Job Title: {job_title}"
    if job_description:
        job_info += f"\nJob Description: {job_description}"

    prompt = (
        "You are a recruitment screening assistant. Your task is to evaluate whether a candidate's CV "
        "is a reasonable match for a specific job position across any industry (such as technology, healthcare, logistics, administration, etc.).\n\n"
        f"=== JOB POSITION ===\n{job_info}\n\n"
        "=== CANDIDATE CV ===\n"
        "(Attached as PDF)\n\n"
        "=== EVALUATION CRITERIA ===\n"
        "Evaluate if the candidate has RELEVANT experience, skills, or education for this position.\n"
        "Be reasonable - the candidate doesn't need to be a perfect match, but their background should "
        "be in a related field. For example:\n"
        "- A delivery driver applying for a taxi driver or logistics coordinator role → suitable\n"
        "- A general nurse applying for a pediatric clinic or clinic assistant role → suitable\n"
        "- A backend developer applying for a frontend developer role → NOT suitable (different tech skillsets)\n"
        "- A cook/chef applying for a nurse or driver role → NOT suitable\n"
        "- A junior administrator applying for a senior administrative assistant role → suitable (they can grow)\n"
        "- A marketing specialist applying for a software engineering role → NOT suitable\n\n"
        "Return your response as a JSON object with exactly these fields:\n"
        '{\n'
        '  "is_suitable": true/false,\n'
        '  "reason": "Brief 1-2 sentence explanation in English"\n'
        '}'
    )

    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    is_prod = os.getenv("APP_ENV", "development") == "production"
    if not is_prod:
        logger.info(f"[CV Screening] Evaluating CV against job: {job_title}")

    response = client.models.generate_content(
        model=model_name,
        contents=[pdf_part, prompt]
    )

    raw_text = response.text.strip() if response.text else ""

    if not is_prod:
        logger.info(f"[CV Screening] Raw LLM response: {raw_text}")

    # Parse JSON from response (handle markdown code blocks)
    json_text = raw_text
    if "```" in json_text:
        # Extract content between code blocks
        match = re.search(r'```(?:json)?\s*\n?(.*?)\n?```', json_text, re.DOTALL)
        if match:
            json_text = match.group(1).strip()

    try:
        parsed = json.loads(json_text)
        return CVScreeningResult(
            is_suitable=parsed.get("is_suitable", True),
            reason=parsed.get("reason", "No reason provided.")
        )
    except (json.JSONDecodeError, KeyError) as e:
        logger.warning(f"[CV Screening] Failed to parse LLM response as JSON: {e}. Raw: {raw_text}")
        # Default to suitable if we can't parse (don't block the candidate)
        return CVScreeningResult(
            is_suitable=True,
            reason="Screening result could not be parsed. Defaulting to approved."
        )


def evaluate_completed_interview(interview_id: int) -> None:
    """
    Background task to evaluate a completed interview.
    Loads the full conversation transcript, vacancy profile, and candidate CV.
    Asks Gemini to rate the quality of responses and overall candidate suitability
    on a scale of 0 to 100, and writes the summary and score back to the database.
    """
    logger.info(f"[Interview Evaluation] Starting background evaluation for interview ID: {interview_id}")
    db = SessionLocal()
    try:
        # 1. Import models dynamically to avoid circular imports
        from src.models import CandidateCV, Interview, InterviewMessage, JobProfile

        # 2. Fetch interview and verify it exists
        interview = db.query(Interview).filter(Interview.id == interview_id).first()
        if not interview:
            logger.error(f"[Interview Evaluation] Interview with ID {interview_id} not found.")
            return

        # 3. Fetch vacancy profile
        job_profile = db.query(JobProfile).filter(JobProfile.id == interview.job_profile_id).first()
        if not job_profile:
            logger.error(f"[Interview Evaluation] Job profile not found for interview {interview_id}.")
            return

        # 4. Fetch candidate CV
        cv = db.query(CandidateCV).filter(CandidateCV.id == interview.candidate_cv_id).first() if interview.candidate_cv_id else None

        # 5. Fetch all interview messages
        messages = db.query(InterviewMessage).filter(
            InterviewMessage.interview_id == interview_id
        ).order_by(InterviewMessage.id).all()

        if not messages:
            logger.warning(f"[Interview Evaluation] No messages found for interview {interview_id}. Skipping evaluation.")
            return

        # 6. Format dialogue transcript
        transcript = ""
        for msg in messages:
            sender = "AI Interviewer" if msg.role == "ai" else "Candidate"
            transcript += f"{sender}: {msg.content}\n\n"

        # 7. Construct prompt
        job_info = f"Job Title: {job_profile.title}"
        if job_profile.description:
            job_info += f"\nJob Description: {job_profile.description}"

        prompt = (
            "You are an expert HR recruitment assessor. Your task is to evaluate a candidate's completed interview and CV "
            "against the job profile, and generate a final evaluation score and executive summary.\n\n"
            f"=== JOB PROFILE ===\n{job_info}\n\n"
            f"=== INTERVIEW DIALOGUE TRANSCRIPT ===\n{transcript}\n"
            "=== EVALUATION CRITERIA ===\n"
            "1. Answer Quality: Evaluate whether the candidate's answers are of high quality, accurate, relevant, and directly address the questions asked.\n"
            "2. Technical Fit: Assess if the candidate possesses the required skills, experience, and knowledge described in the Job Profile based on both the CV and their answers.\n"
            "3. Final Score: Assign a score from 0.00 to 100.00 representing candidate fit. High quality answers and strong match to the role should yield a higher score.\n"
            "4. Summary: Write a clear executive summary (1-2 paragraphs in English) highlighting their strengths, weaknesses, and performance assessment.\n\n"
            "Return your response as a JSON object with exactly these fields:\n"
            '{\n'
            '  "score": 0.00 to 100.00,\n'
            '  "summary": "Detailed executive summary in English"\n'
            '}'
        )

        contents = [prompt]

        # 8. Load CV PDF if it exists
        if cv and cv.file_path:
            try:
                physical_path = cv.file_path.lstrip("/")
                if os.path.exists(physical_path):
                    with open(physical_path, "rb") as f:
                        pdf_bytes = f.read()
                    pdf_part = types.Part.from_bytes(
                        data=pdf_bytes,
                        mime_type="application/pdf"
                    )
                    contents.insert(0, pdf_part)
                    logger.info("[Interview Evaluation] Attached CV PDF for evaluation.")
                else:
                    logger.warning(f"[Interview Evaluation] CV file not found at {physical_path}. Evaluating without PDF.")
            except Exception as e:
                logger.warning(f"[Interview Evaluation] Failed to read CV PDF: {e}. Evaluating without PDF.")

        # 9. Call Gemini
        client = genai.Client(api_key=api_key)
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

        response = client.models.generate_content(
            model=model_name,
            contents=contents
        )

        raw_text = response.text.strip() if response.text else ""

        # 10. Parse result
        json_text = raw_text
        if "```" in json_text:
            match = re.search(r'```(?:json)?\s*\n?(.*?)\n?```', json_text, re.DOTALL)
            if match:
                json_text = match.group(1).strip()

        try:
            parsed = json.loads(json_text)
            score = float(parsed.get("score", 0.00))
            summary = parsed.get("summary", "No evaluation summary generated.")

            # Clamp score
            score = max(0.00, min(100.00, score))

            # 11. Save back to database
            interview.score = score
            interview.summary = summary
            db.commit()
            logger.info(f"[Interview Evaluation] Successfully evaluated interview {interview_id}. Score: {score}")

        except Exception as e:
            logger.exception(f"[Interview Evaluation] Failed to parse LLM evaluation response: {e}. Raw response was: {raw_text}")

    except Exception as e:
        logger.exception(f"[Interview Evaluation] Unexpected error during background evaluation: {e}")
    finally:
        db.close()

