import asyncio
import os
import wave
import math
import struct
import json
import websockets
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Import database session helper to find an active interview
# We can read from database directly to get the latest active interview UUID
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@db:5432/interviewer")

def get_active_interview_uuid():
    engine = create_engine(DATABASE_URL)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = SessionLocal()
    try:
        # Import models inside function to avoid path issues
        # Or just query the DB directly using SQL
        res = db.execute(
            text("SELECT uuid FROM interviews WHERE status = 'active' ORDER BY id DESC LIMIT 1")
        ).fetchone()
        if res:
            return res[0]
        return None
    finally:
        db.close()

def generate_tone_wav(filepath, duration=2.0, freq=440.0, rate=16000):
    """
    Generates a simple 440Hz sine wave tone and saves it as a WAV file.
    """
    print(f"Generating test WAV file at {filepath}...")
    with wave.open(filepath, 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)  # 16-bit PCM
        wav.setframerate(rate)
        
        num_samples = int(duration * rate)
        for i in range(num_samples):
            value = int(32767.0 * math.sin(2.0 * math.pi * freq * i / rate))
            data = struct.pack('<h', value)
            wav.writeframesraw(data)
    print("WAV file generated successfully.")

async def run_ws_audio_client():
    # 1. Get active interview UUID
    uuid_str = get_active_interview_uuid()
    if not uuid_str:
        print("ERROR: No active interview found in the database. Please run seed.py first.")
        return
    
    print(f"Using active interview UUID: {uuid_str}")
    
    # 2. Generate a temporary tone file
    wav_path = "/tmp/test_tone.wav"
    generate_tone_wav(wav_path, duration=1.5, freq=440.0)
    
    # 3. Connect to the WebSocket
    ws_url = f"ws://localhost:8000/api/interviews/ws/{uuid_str}"
    print(f"Connecting to WebSocket: {ws_url}...")
    
    async with websockets.connect(ws_url) as websocket:
        print("Connected successfully!")
        
        # Read the WAV file and send it in chunks
        chunk_size = 4096  # 4KB chunks
        with open(wav_path, "rb") as f:
            audio_data = f.read()
        
        print(f"Total audio size: {len(audio_data)} bytes. Sending in chunks...")
        
        for i in range(0, len(audio_data), chunk_size):
            chunk = audio_data[i:i+chunk_size]
            # Send binary data chunk
            await websocket.send(chunk)
            # Sleep briefly to simulate streaming
            await asyncio.sleep(0.05)
            
        print("Audio chunks sent. Sending 'DONE' text command...")
        # Send DONE command
        await websocket.send("DONE")
        
        # Listen for the response
        print("Waiting for response from server...")
        try:
            while True:
                response_str = await websocket.recv()
                response = json.loads(response_str)
                print(f"Received: {response}")
                
                if response.get("type") == "done":
                    print("Stream completed successfully.")
                    break
                elif response.get("type") == "error":
                    print(f"Error received: {response.get('message')}")
                    break
        except asyncio.TimeoutError:
            print("Timeout waiting for response.")
        except Exception as err:
            print(f"Connection ended with error: {err}")

    # Clean up file
    if os.path.exists(wav_path):
        os.remove(wav_path)

if __name__ == "__main__":
    asyncio.run(run_ws_audio_client())
