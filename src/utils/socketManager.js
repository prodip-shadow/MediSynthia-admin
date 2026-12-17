import { io } from "socket.io-client";
import { API_URL } from "../api/adminApi";

let sharedSocket = null;
let activeConsumers = 0;

/**
 * Returns a shared Socket.IO client instance for the authenticated admin session,
 * preventing duplicate connections between Navbar and Messenger.
 */
export const acquireAdminSocket = () => {
  if (!sharedSocket) {
    sharedSocket = io(API_URL, {
      withCredentials: true,
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      autoConnect: true,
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
  }
};
