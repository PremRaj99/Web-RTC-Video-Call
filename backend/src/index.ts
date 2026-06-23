import { WebSocketServer } from 'ws';
import { roomManager } from './roomManager';
import express, { Request, Response } from 'express';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const frontendDistPath = path.resolve(__dirname, '..', '..', 'frontend', 'dist');

app.use(express.static(frontendDistPath));

app.get(/.*/, (_req: Request, res: Response) => {
  res.sendFile(path.resolve(frontendDistPath, 'index.html'));
});
app.listen(PORT, () => {
  console.log(`API Gateway is running in ${NODE_ENV} environment at http://localhost:${PORT}`);
});

const wss = new WebSocketServer({ port: 8080 });

type Message = {
  type: 'offer' | 'answer' | 'ice-candidate';
  offer?: Record<string, unknown>;
  answer?: Record<string, unknown>;
  candidate?: {
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
    usernameFragment?: string | null;
  };
};

wss.on('connection', function connection(ws) {
  console.log('WebSocket connection established');
  ws.on('error', console.error);

  const assignment = roomManager.enqueuePeer(ws);
  if (assignment) {
    ws.send(JSON.stringify(assignment));
  } else {
    console.log(`User queued. Waiting users: ${roomManager.getWaitingCount()}`);
  }

  ws.on('message', function message(data) {
    const parseData: Message = JSON.parse(data.toString());

    if (parseData.type === 'offer' && parseData.offer) {
      console.log('offer received');
    } else if (parseData.type === 'answer' && parseData.answer) {
      console.log('answer received');
    } else if (parseData.type === 'ice-candidate' && parseData.candidate) {
      console.log('ice candidate received');
    } else {
      console.warn('Received unknown message type:', parseData.type);
      return;
    }

    roomManager.relayToRoom(ws, parseData);
  });

  ws.on('close', () => {
    roomManager.removePeer(ws);
    console.log('WebSocket connection closed');
  });
});

console.log('WebSocket server is running on ws://localhost:8080');