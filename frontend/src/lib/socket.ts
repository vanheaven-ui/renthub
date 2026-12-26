import { io as socketIOClient, Socket } from "socket.io-client";

let socket: Socket;

// Connects/returns the existing socket. Does NOT add listeners here.
export const connectSocket = (): Socket => {
  if (!socket || !socket.connected) {
    socket = socketIOClient(process.env.NEXT_PUBLIC_BACKEND_URL!, {
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000, // Exponential backoff, capped at 10s
      randomizationFactor: 0.5,
      transports: ["websocket"],
    });
  }
  return socket;
};

// Initializes the socket and returns the instance.
// Removed listeners here, they will be handled by the AuthProvider's useEffect.
export const initSocket = (): Socket => {
  const s = connectSocket();
  // If it's the first time and autoConnect is false, we should explicitly call .connect()
  if (!s.connected) {
    s.connect();
  }
  return s;
};

export { socket };
