from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from pydantic import BaseModel
from orchestrator import SimulationOrchestrator
import uvicorn
import json
import os

app = FastAPI()
orchestrator = SimulationOrchestrator()

# --- DATA MODELS ---
class ProfileUpdate(BaseModel):
    agent_id: str
    traits: str
    current_activity: str
    style: str

class UserUpdate(BaseModel):
    name: str
    about_me: str
    relationship_context: str

@app.get("/")
async def root():
    return {"status": "LifeSim Backend Running"}

@app.get("/get_profile/{agent_id}")
async def get_profile(agent_id: str):
    if os.path.exists(orchestrator.profiles_path):
        with open(orchestrator.profiles_path, "r") as f:
            profiles = json.load(f)
    else:
        profiles = {}
    return profiles.get(agent_id, {})

@app.post("/update_profile")
async def update_profile(data: ProfileUpdate):
    if os.path.exists(orchestrator.profiles_path):
        with open(orchestrator.profiles_path, "r") as f:
            profiles = json.load(f)
    else:
        profiles = {}

    if data.agent_id not in profiles:
        profiles[data.agent_id] = {"name": data.agent_id}

    profiles[data.agent_id]["traits"] = data.traits
    profiles[data.agent_id]["current_activity"] = data.current_activity
    profiles[data.agent_id]["style"] = data.style

    with open(orchestrator.profiles_path, "w") as f:
        json.dump(profiles, f, indent=2)
    return {"status": "success"}

@app.post("/update_user")
async def update_user(data: UserUpdate):
    if os.path.exists(orchestrator.profiles_path):
        with open(orchestrator.profiles_path, "r") as f:
            profiles = json.load(f)
    else:
        profiles = {}

    profiles["user"] = {
        "name": data.name,
        "about_me": data.about_me,
        "relationship_context": data.relationship_context
    }

    with open(orchestrator.profiles_path, "w") as f:
        json.dump(profiles, f, indent=2)
    return {"status": "success"}

# --- SOCKET LOGIC WITH REGENERATE ---
@app.websocket("/ws/simulation")
async def websocket_endpoint(websocket: WebSocket, agent_id: str = "Mom"):
    await websocket.accept()
    print(f"📱 Connected: {agent_id}")
    await orchestrator.send_history_to_app(websocket, agent_id)
    try:
        while True:
            data = await websocket.receive_json()
            
            command_type = data.get("type", "message")
            
            if command_type == "message":
                await orchestrator.process_user_input(websocket, agent_id, data.get("content"))
            
            elif command_type == "regenerate":
                context_instruction = data.get("content", "")
                await orchestrator.regenerate_last_response(websocket, agent_id, context_instruction)

    except WebSocketDisconnect:
        print(f"❌ {agent_id} Disconnected")
    except Exception as e:
        print(f"🔥 Error: {e}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)