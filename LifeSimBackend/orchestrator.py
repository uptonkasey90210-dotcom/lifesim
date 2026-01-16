import os
import json
import requests
from fastapi import WebSocket

class SimulationOrchestrator:
    def __init__(self):
        self.llm_url = "http://localhost:11434/v1/chat/completions"
        self.headers = {"Authorization": "Bearer ollama"}
        self.model = "sam860/dolphin3-llama3.2:3b"
        
        self.memory_path = "memories"
        self.profiles_path = "profiles.json"
        
        if not os.path.exists(self.memory_path):
            os.makedirs(self.memory_path)

    # --- HELPERS ---
    def safe_load_json(self, path, default_value):
        if not os.path.exists(path): return default_value
        try:
            with open(path, "r") as f: return json.load(f)
        except: return default_value

    def load_profile(self, agent_id):
        data = self.safe_load_json(self.profiles_path, {})
        return data.get(agent_id, {})

    def get_user_context(self):
        data = self.safe_load_json(self.profiles_path, {})
        return data.get("user", {"name": "User", "about_me": "", "relationship_context": ""})

    def _get_file_path(self, agent_id):
        return os.path.join(self.memory_path, f"{agent_id}.json")

    def load_history(self, agent_id):
        return self.safe_load_json(self._get_file_path(agent_id), [])

    def save_message(self, agent_id, role, text):
        try:
            history = self.load_history(agent_id)
            history.append({"role": role, "content": text})
            with open(self._get_file_path(agent_id), "w") as f:
                json.dump(history, f, indent=2)
        except: pass

    # --- RELATIONSHIP LOGIC ---
    def get_relationship_instruction(self, agent_id, user_name):
        if agent_id == "Dad":
            return f"You are Dad. The user is {user_name}, your SON."
        elif agent_id == "Mom":
            return f"You are Mom. The user is {user_name}, your SON."
        elif agent_id == "Sibling":
            return f"You are the Sibling. The user is {user_name}, your BROTHER."
        else:
            return f"You are chatting with {user_name}."

    # --- MAIN CHAT LOGIC ---
    async def process_user_input(self, websocket: WebSocket, agent_id: str, user_text: str):
        print(f"🧠 {agent_id} received: {user_text}")
        self.save_message(agent_id, "user", user_text)

        # 1. Load Data
        profile = self.load_profile(agent_id)
        name = profile.get("name", agent_id)
        traits = profile.get("traits", "Neutral")
        activity = profile.get("current_activity", "Standing there")
        style = profile.get("style", "Normal speech")

        user_profile = self.get_user_context()
        user_name = user_profile.get("name", "Asher")
        
        relationship = self.get_relationship_instruction(agent_id, user_name)

        print(f"🎭 PROMPT: {name} | Act: {activity} | User: {user_name}")

        # 2. System Prompt
        system_prompt = {
            "role": "system",
            "content": f"""
            Roleplay as **{name}**.
            
            **CONTEXT:**
            - {relationship}
            - Your Current Action: {activity}
            - Your Mood: {traits}
            - Your Speaking Style: {style}

            **INSTRUCTIONS:**
            - Reply to {user_name}.
            - You MUST speak verbally. Do not stay silent.
            - Include a short physical action in *asterisks* if relevant.
            - Keep it short (1-2 sentences).
            - Do NOT write a script. Just talk.
            """
        }
        
        full_history = self.load_history(agent_id)
        context_window = full_history[-10:] 
        messages = [system_prompt] + context_window

        await self.run_inference(websocket, agent_id, messages)

    # --- REGENERATE LOGIC ---
    async def regenerate_last_response(self, websocket: WebSocket, agent_id: str, instruction: str):
        print(f"♻️ REGENERATE REQUEST: {instruction}")
        
        # 1. Load & Trim History
        history = self.load_history(agent_id)
        if history and history[-1]["role"] == "assistant":
            history.pop()
        
        # Save trimmed history
        with open(self._get_file_path(agent_id), "w") as f:
            json.dump(history, f, indent=2)

        # 2. Prepare Context
        profile = self.load_profile(agent_id)
        name = profile.get("name", agent_id)
        traits = profile.get("traits", "Neutral")
        activity = profile.get("current_activity", "Standing there")
        
        user_profile = self.get_user_context()
        user_name = user_profile.get("name", "User")
        relationship = self.get_relationship_instruction(agent_id, user_name)

        # 3. Prompt with Feedback
        system_prompt = {
            "role": "system",
            "content": f"""
            Roleplay as **{name}**.
            
            **CONTEXT:**
            - {relationship}
            - Current Action: {activity}
            
            **REGENERATION INSTRUCTION (CRITICAL):**
            - The user did not like your last response.
            - They gave this feedback: "{instruction}"
            - You must rewrite your response following that feedback.
            """
        }
        
        context_window = history[-10:]
        messages = [system_prompt] + context_window

        await self.run_inference(websocket, agent_id, messages)

    # --- SHARED INFERENCE FUNCTION ---
    async def run_inference(self, websocket: WebSocket, agent_id: str, messages: list):
        try:
            response = requests.post(
                self.llm_url,
                headers=self.headers,
                json={
                    "model": self.model, 
                    "messages": messages, 
                    "stream": True,
                    "stop": ["User:", "Asher:", "\n\n"] 
                },
                stream=True
            )
            
            full_reply = ""
            for line in response.iter_lines():
                if line:
                    decoded = line.decode('utf-8').strip()
                    if decoded.startswith("data: "):
                        json_str = decoded[6:]
                        if json_str == "[DONE]": break
                        try:
                            chunk = json.loads(json_str)
                            token = chunk.get("choices", [{}])[0].get("delta", {}).get("content", "")
                            if token:
                                full_reply += token
                                await websocket.send_json({"type": "text_stream", "text": token})
                        except: pass
            
            self.save_message(agent_id, "assistant", full_reply)
            await websocket.send_json({"type": "full_response", "text": ""})

        except Exception as e:
            print(f"🔥 Error: {e}")