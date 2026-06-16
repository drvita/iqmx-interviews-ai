import os
import logging
import base64
import uuid
import asyncio
import re
import anyio
from src.services.transcription import get_transcriber
from src.crud import interview as crud_interview
from src.models import Interview, InterviewMessage
from src.services.skills import get_recruiter_skills_prompt
from src.services.llm import stream_next_question
from src.services.tts import synthesize_text_to_base64, extract_sentences
from src.schemas.enums import MessageRole
from src.db.session import SessionLocal
from src.services.storage import get_storage_service

logger = logging.getLogger(__name__)


class AIInterviewerPipeline:
    def __init__(self, interview: Interview, db=None):
        self.interview = interview
        self.candidate = interview.candidate
        self.job_profile = interview.job_profile
        self.db = db

    def _get_last_question_number(self) -> int:
        if not self.db:
            return 0
        ai_messages = (
            self.db.query(InterviewMessage)
            .filter(
                InterviewMessage.interview_id == self.interview.id,
                InterviewMessage.role == MessageRole.AI.value
            )
            .order_by(InterviewMessage.id.desc())
            .all()
        )
        for msg in ai_messages:
            match = re.search(r'\[q(\d+)\]', msg.content)
            if match:
                return int(match.group(1))
        return 0

    def _clean_text(self, text: str) -> str:
        text = re.sub(r'\[q\d+\]', '', text)
        text = re.sub(r'\[end\]', '', text)
        return text.strip()

    def _open_and_write(self, filepath: str, data: bytes) -> str:
        try:
            filename = os.path.basename(filepath)
            storage_service = get_storage_service()
            import io
            file_obj = io.BytesIO(data)
            return storage_service.save_file("audios", filename, file_obj)
        except Exception as e:
            logger.error(f"Failed to write audio file {filepath}: {e}")
            return f"/media/audios/{os.path.basename(filepath)}"

    async def _save_audio_file_async(self, filepath: str, audio_bytes: bytes):
        try:
            await anyio.to_thread.run_sync(self._open_and_write, filepath, audio_bytes)
        except Exception as e:
            logger.error(f"Failed to save audio file async in background: {e}")

    def _save_human_data_background(
        self, 
        current_human_filepath: str, 
        audio_bytes: bytes, 
        transcription: str,
        human_filename: str
    ):
        bg_db = SessionLocal()
        try:
            human_audio_url = self._open_and_write(current_human_filepath, audio_bytes)
            crud_interview.create_interview_message(
                db=bg_db,
                interview_id=self.interview.id,
                role=MessageRole.HUMAN.value,
                content=transcription,
                audio_url=human_audio_url
            )
        except Exception as e:
            logger.error(f"Error saving human data in background: {e}")
        finally:
            bg_db.close()

    def _save_ai_data_background(
        self,
        ai_filepath: str,
        audio_bytes: bytes,
        text: str,
        ai_filename: str
    ):
        bg_db = SessionLocal()
        try:
            ai_audio_url = self._open_and_write(ai_filepath, audio_bytes)
            crud_interview.create_interview_message(
                db=bg_db,
                interview_id=self.interview.id,
                role=MessageRole.AI.value,
                content=text,
                audio_url=ai_audio_url
            )
        except Exception as e:
            logger.error(f"Error saving AI data in background: {e}")
        finally:
            bg_db.close()

    def _save_audio_b1_background(
        self,
        ai_filepath: str,
        ai_audio_bytes: bytes,
        last_message_id: int,
        ai_filename: str
    ):
        bg_db = SessionLocal()
        try:
            ai_audio_url = self._open_and_write(ai_filepath, ai_audio_bytes)
            db_msg = bg_db.query(InterviewMessage).filter(InterviewMessage.id == last_message_id).first()
            if db_msg:
                db_msg.audio_url = ai_audio_url
                bg_db.commit()
        except Exception as e:
            logger.error(f"Error saving B1 audio in background: {e}")
        finally:
            bg_db.close()

    def _get_system_prompt(self) -> str:
        candidate_name = self.candidate.full_name if self.candidate else "Candidate"
        job_title = self.job_profile.title if self.job_profile else "the position"
        job_desc = self.job_profile.description if self.job_profile else ""
        custom_instructions = (
            self.job_profile.system_prompt 
            if self.job_profile and self.job_profile.system_prompt 
            else ""
        )

        skills_instructions = get_recruiter_skills_prompt()

        cv_summary = ""
        if self.interview.candidate_cv and self.interview.candidate_cv.summary:
            cv_summary = self.interview.candidate_cv.summary

        prompt = (
            f"You are a human, empathetic, professional, and intelligent recruitment interviewer. "
            f"Your goal is to conduct a smooth and natural job interview with the candidate {candidate_name} "
            f"for the '{job_title}' position.\n\n"
        )

        if cv_summary:
            prompt += (
                f"Candidate CV Summary:\n"
                f"{cv_summary}\n\n"
            )

        prompt += (
            f"Job Position Details:\n"
            f"{job_desc}\n\n"
            f"Interview Guidelines and Skills:\n"
            f"{skills_instructions}\n\n"
            f"Interview Instructions:\n"
            f"- Maintain a friendly, cordial, and professional tone.\n"
            f"- Ask appropriate, simple, and direct questions, one at a time.\n"
            f"- Your goal is solely to guide the conversation to obtain the candidate's answers and experience in the clearest way possible.\n"
            f"- DO NOT evaluate the candidate's answers or provide feedback on whether they answered well or poorly during the interview.\n"
            f"- If you decide to conclude the interview or bid a final farewell, you must thank the candidate and end your response exactly with the '[end]' flag.\n"
        )

        last_q = self._get_last_question_number()
        current_question_num = last_q + 1

        prompt += (
            f"\nQuestion Control:\n"
            f"- You must label each new question you ask by appending the '[qX]' flag exactly at the end of your response (where X is the number of the current question, starting at 1). Example: 'What has been your biggest challenge? [q1]'\n"
            f"- The last recorded question was: [q{last_q}].\n"
            f"- If you are going to ask a new question, you must end your response exactly with the '[q{current_question_num}]' flag.\n"
            f"- If you are only greeting, introducing yourself, clarifying, or answering a question from the candidate without asking a new question about the position, you MUST NOT add any new flag (you can omit it or keep '[q{last_q}]').\n"
        )

        if self.job_profile and self.job_profile.max_messages:
            max_msgs = self.job_profile.max_messages
            prompt += (
                f"\nInterview Limits:\n"
                f"- This interview consists of a maximum of {max_msgs} interviewer questions.\n"
                f"- You are on question {current_question_num} of {max_msgs}.\n"
            )
            if current_question_num == max_msgs:
                prompt += (
                    f"- IMPORTANT!: This is the LAST question of the interview. Ask the question normally, ending with '[q{max_msgs}]'.\n"
                )
            elif current_question_num > max_msgs:
                prompt += (
                    f"- IMPORTANT!: You have reached the limit of {max_msgs} questions. DO NOT ask any more questions. Thank the candidate for their time, bid a friendly farewell, and end your response by adding the '[end]' flag exactly at the end. Example: 'With this we conclude the questions. Thank you very much! [end]'\n"
                )

        if custom_instructions:
            prompt += f"\nJob-Specific Instructions:\n{custom_instructions}\n"
            
        return prompt

    async def _llm(self, history_messages: list[tuple[str, str]] = None, user_message: str = None):
        """
        Generates the next question/response in streaming mode.
        Defaults to the opening greeting and first question if history and user_message are not provided.
        """
        system_prompt = self._get_system_prompt()
        
        if history_messages is None:
            history_messages = []
        if user_message is None:
            user_message = "Inicia la entrevista con una bienvenida breve y tu primera pregunta."

        # Clean flags from history_messages before sending to LLM
        cleaned_history = []
        for role, content in history_messages:
            cleaned_history.append((role, self._clean_text(content)))

        # Clean flags from user_message before sending to LLM
        cleaned_user_message = self._clean_text(user_message)

        async for chunk in stream_next_question(
            system_prompt=system_prompt,
            history_messages=cleaned_history,
            user_message=cleaned_user_message
        ):
            yield chunk

    async def _stt(
        self, 
        audio_bytes: bytes, 
        mime_type: str, 
        msg_uuid: str
    ) -> str:
        """
        Transcribes the candidate's audio/video, saves the audio file and registers 
        the candidate's message in the database in the background.
        """
        # 1. Clean and evaluate mime_type (e.g. "video/webm;codecs=vp8,opus" -> "video/webm")
        clean_mime_type = mime_type.split(";")[0].strip() if mime_type else "audio/webm"
        
        # Determine file extension based on cleaned mime_type
        extension = "webm" if "webm" in clean_mime_type else "mp3"
        human_filename = f"{self.interview.uuid}_human_{msg_uuid}.{extension}"
        current_human_filepath = os.path.join("media", "audios", human_filename)
        
        # 2. Get transcription synchronously
        transcriber = get_transcriber()
        transcription = transcriber.transcribe_bytes(audio_bytes, mime_type=clean_mime_type)

        # 3. Save file and persist message in background if transcription is not empty
        if transcription.strip() and self.db:
            asyncio.create_task(
                anyio.to_thread.run_sync(
                    self._save_human_data_background,
                    current_human_filepath,
                    audio_bytes,
                    transcription,
                    human_filename
                )
            )
        else:
            asyncio.create_task(self._save_audio_file_async(current_human_filepath, audio_bytes))

        logger.info(f"Candidate audio file path: {os.path.abspath(current_human_filepath)}")
        return transcription

    async def _tts(self, text: str, msg_uuid: str) -> bytes:
        """
        Synthesizes the entire AI text response into a single MP3 audio buffer.
        Saves the synthesized MP3 audio file and persists the AI message in the database in the background.
        """
        # 1. Synthesize the text
        audio_b64 = await synthesize_text_to_base64(self._clean_text(text))
        audio_bytes = base64.b64decode(audio_b64)

        # 2. Define filenames and file paths
        ai_filename = f"{self.interview.uuid}_ai_{msg_uuid}.mp3"
        ai_filepath = os.path.join("media", "audios", ai_filename)

        # 3. Save to disk and database in background
        if text.strip() and self.db:
            asyncio.create_task(
                anyio.to_thread.run_sync(
                    self._save_ai_data_background,
                    ai_filepath,
                    audio_bytes,
                    text,
                    ai_filename
                )
            )

        return audio_bytes

    def _get_history(self, limit: int = 6):
        """
        Retrieves the last N messages from the database history for the current interview.
        """
        if not self.db:
            logger.warning("get_history was called without a database session initialized.")
            return []
        return crud_interview.get_interview_messages_history(
            db=self.db,
            interview_id=self.interview.id,
            limit=limit
        )

    async def handle_start(self, msg_uuid: str):
        """
        Processes the 'START' event logic and yields JSON payloads for WebSocket consumption.
        """
        history_messages = self._get_history(limit=6)

        if not history_messages:
            # Case A: No history -> Generate first question from scratch
            yield {"type": "status", "message": "Generando primera pregunta..."}

            full_response_text = ""
            sentence_buffer = ""

            async for text_chunk in self._llm():
                if text_chunk:
                    full_response_text += text_chunk
                    yield {"type": "chunk", "text": text_chunk}

                    # Segment sentences and synthesize via edge-tts in real-time
                    sentence_buffer += text_chunk
                    sentences, sentence_buffer = extract_sentences(sentence_buffer)
                    for sentence in sentences:
                        try:
                            cleaned_sentence = self._clean_text(sentence)
                            if cleaned_sentence.strip():
                                audio_b64 = await synthesize_text_to_base64(cleaned_sentence)
                                yield {"type": "audio", "audio": audio_b64}
                        except Exception as tts_err:
                            logger.error(f"TTS synthesis failed for sentence: '{sentence}': {tts_err}")

            # Flush remaining sentence buffer at the end
            if sentence_buffer.strip():
                try:
                    cleaned_remainder = self._clean_text(sentence_buffer.strip())
                    if cleaned_remainder.strip():
                        audio_b64 = await synthesize_text_to_base64(cleaned_remainder)
                        yield {"type": "audio", "audio": audio_b64}
                except Exception as tts_err:
                    logger.error(f"TTS synthesis failed for final remainder: {tts_err}")

            if full_response_text.strip():
                await self._tts(full_response_text, msg_uuid)

            if "[end]" in full_response_text:
                yield {"type": "end"}
            else:
                yield {"type": "done"}

        else:
            last_message = history_messages[-1]

            if last_message.role == MessageRole.AI.value:
                # Subcase B1: Last message is AI -> Repeat the question and generate its audio
                yield {"type": "status", "message": "Reanudando pregunta..."}
                yield {"type": "chunk", "text": last_message.content}

                sentence_buffer = last_message.content
                ai_audio_chunks = []

                # Segment and synthesize the text to base64 audio
                sentences, sentence_buffer = extract_sentences(sentence_buffer)
                for sentence in sentences:
                    try:
                        cleaned_sentence = self._clean_text(sentence)
                        if cleaned_sentence.strip():
                            audio_b64 = await synthesize_text_to_base64(cleaned_sentence)
                            yield {"type": "audio", "audio": audio_b64}
                            ai_audio_chunks.append(base64.b64decode(audio_b64))
                    except Exception as tts_err:
                        logger.error(f"TTS synthesis failed for sentence: '{sentence}': {tts_err}")

                if sentence_buffer.strip():
                    try:
                        cleaned_remainder = self._clean_text(sentence_buffer.strip())
                        if cleaned_remainder.strip():
                            audio_b64 = await synthesize_text_to_base64(cleaned_remainder)
                            yield {"type": "audio", "audio": audio_b64}
                            ai_audio_chunks.append(base64.b64decode(audio_b64))
                    except Exception as tts_err:
                        logger.error(f"TTS synthesis failed for final remainder: {tts_err}")

                # Save complete generated audio to disk in background and update the message
                ai_filename = f"{self.interview.uuid}_ai_{msg_uuid}.mp3"
                ai_filepath = os.path.join("media", "audios", ai_filename)
                if ai_audio_chunks:
                    ai_audio_bytes = b"".join(ai_audio_chunks)
                    
                    asyncio.create_task(
                        anyio.to_thread.run_sync(
                            self._save_audio_b1_background,
                            ai_filepath,
                            ai_audio_bytes,
                            last_message.id,
                            ai_filename
                        )
                    )

                if "[end]" in last_message.content:
                    yield {"type": "end"}
                else:
                    yield {"type": "done"}

            else:
                # Subcase B2: Last message is HUMAN -> Respond to that message
                yield {"type": "status", "message": "Generando respuesta..."}

                # Build history (excluding the last message which is the user prompt)
                history_list = [(msg.role, msg.content) for msg in history_messages[:-1]]
                user_message = last_message.content

                full_response_text = ""
                sentence_buffer = ""

                async for text_chunk in self._llm(
                    history_messages=history_list,
                    user_message=user_message
                ):
                    if text_chunk:
                        full_response_text += text_chunk
                        yield {"type": "chunk", "text": text_chunk}

                        # Segment sentences and synthesize via edge-tts in real-time
                        sentence_buffer += text_chunk
                        sentences, sentence_buffer = extract_sentences(sentence_buffer)
                        for sentence in sentences:
                            try:
                                cleaned_sentence = self._clean_text(sentence)
                                if cleaned_sentence.strip():
                                    audio_b64 = await synthesize_text_to_base64(cleaned_sentence)
                                    yield {"type": "audio", "audio": audio_b64}
                            except Exception as tts_err:
                                logger.error(f"TTS synthesis failed for sentence: '{sentence}': {tts_err}")

                # Flush remaining sentence buffer at the end
                if sentence_buffer.strip():
                    try:
                        cleaned_remainder = self._clean_text(sentence_buffer.strip())
                        if cleaned_remainder.strip():
                            audio_b64 = await synthesize_text_to_base64(cleaned_remainder)
                            yield {"type": "audio", "audio": audio_b64}
                    except Exception as tts_err:
                        logger.error(f"TTS synthesis failed for final remainder: {tts_err}")

                if full_response_text.strip():
                    await self._tts(full_response_text, msg_uuid)

                if "[end]" in full_response_text:
                    yield {"type": "end"}
                else:
                    yield {"type": "done"}

    async def handle_done(self, audio_bytes: bytes, mime_type: str, msg_uuid: str):
        """
        Processes the 'DONE' event logic (transcription, empty fallback, and LLM response/speech generation)
        and yields JSON payloads for WebSocket consumption.
        """
        yield {"type": "status", "message": "Transcribing audio..."}

        transcription = await self._stt(
            audio_bytes=audio_bytes,
            mime_type=mime_type,
            msg_uuid=msg_uuid
        )
        logger.info(f"Synchronous transcription result: '{transcription}'")

        yield {
            "type": "transcription",
            "text": transcription
        }

        if not transcription.strip():
            logger.info("Transcription is empty. Prompting user to repeat.")
            fallback_msg = "Lo siento, no logré escucharte bien. ¿Podrías repetir tu respuesta?"
            
            yield {
                "type": "chunk",
                "text": fallback_msg
            }
            
            try:
                audio_b64 = await synthesize_text_to_base64(fallback_msg)
                yield {
                    "type": "audio",
                    "audio": audio_b64
                }
            except Exception as tts_err:
                logger.error(f"TTS synthesis failed for fallback message: {tts_err}")
                
            yield {"type": "done"}
            return

        history_messages = self._get_history(limit=6)
        history_list = [(msg.role, msg.content) for msg in history_messages]

        yield {"type": "status", "message": "Generando respuesta..."}

        full_response_text = ""
        sentence_buffer = ""

        async for text_chunk in self._llm(
            history_messages=history_list,
            user_message=transcription
        ):
            if text_chunk:
                full_response_text += text_chunk
                yield {"type": "chunk", "text": text_chunk}

                # Segment sentences and synthesize via edge-tts in real-time
                sentence_buffer += text_chunk
                sentences, sentence_buffer = extract_sentences(sentence_buffer)
                for sentence in sentences:
                    try:
                        cleaned_sentence = self._clean_text(sentence)
                        if cleaned_sentence.strip():
                            audio_b64 = await synthesize_text_to_base64(cleaned_sentence)
                            yield {"type": "audio", "audio": audio_b64}
                    except Exception as tts_err:
                        logger.error(f"TTS synthesis failed for sentence: '{sentence}': {tts_err}")

        # Flush remaining sentence buffer at the end
        if sentence_buffer.strip():
            try:
                cleaned_remainder = self._clean_text(sentence_buffer.strip())
                if cleaned_remainder.strip():
                    audio_b64 = await synthesize_text_to_base64(cleaned_remainder)
                    yield {"type": "audio", "audio": audio_b64}
            except Exception as tts_err:
                logger.error(f"TTS synthesis failed for final remainder: {tts_err}")

        if full_response_text.strip():
            await self._tts(full_response_text, msg_uuid)

        if "[end]" in full_response_text:
            yield {"type": "end"}
        else:
            yield {"type": "done"}
