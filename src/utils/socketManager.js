import { io } from "socket.io-client";
import { API_URL } from "../api/adminApi";

let sharedSocket = null;
let activeToken = null;
let activeConsumers = 0;

/**
 * Returns a shared Socket.IO client instance for the authenticated admin session,
 * preventing duplicate connections between Navbar and Messenger.
 */
export const acquireAdminSocket = (token) => {
  if (sharedSocket && activeToken !== token) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }

  if (!sharedSocket) {
    activeToken = token;
    sharedSocket = io(API_URL, {
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      autoConnect: true,
      auth: { token },
    });
  }

  activeConsumers += 1;
  return sharedSocket;
};

/**
 * Releases a consumer reference and disconnects when no active consumers remain.
 */
export const releaseAdminSocket = () => {
  activeConsumers = Math.max(0, activeConsumers - 1);
  if (activeConsumers === 0 && sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
    activeToken = null;
  }
};
