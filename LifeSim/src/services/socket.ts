class SocketService {
  private socket: WebSocket | null = null;
  private messageCallback: ((data: any) => void) | null = null;
  
  // YOUR IP
  private baseUrl: string = 'ws://192.168.254.93:8000/ws/simulation'; 

  connect(agentId: string, onMessage: (data: any) => void) {
    if (this.socket) this.socket.close();
    this.messageCallback = onMessage;

    console.log(`🔌 Connecting to ${agentId}...`);
    this.socket = new WebSocket(`${this.baseUrl}?agent_id=${agentId}`);

    this.socket.onopen = () => console.log('✅ Connected');
    this.socket.onmessage = (e) => {
        try { if (this.messageCallback) this.messageCallback(JSON.parse(e.data)); }
        catch (err) { console.error("Socket Parse Error", err); }
    };
    this.socket.onclose = () => console.log('❌ Disconnected');
    this.socket.onerror = (e) => console.log('⚠️ Error', e);
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
      this.messageCallback = null;
    }
  }

  sendMessage(text: string) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: "message", content: text }));
    }
  }

  sendRegenerate(instruction: string) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: "regenerate", content: instruction }));
    }
  }
}

export const socketService = new SocketService();