import { createHash } from 'node:crypto';
import type { IncomingMessage, Server as HttpServer } from 'node:http';
import net from 'node:net';
import type { Duplex } from 'node:stream';
import type { FastifyInstance } from 'fastify';
import { isValidKaraokePeerId, sanitizeKaraokeVoiceRoomId } from './karaoke-media.js';

/**
 * Zero-dependency RFC 6455 binary WebSocket voice relay for Karaoke rooms.
 *
 * Wire protocol (binary frames, opcode 0x02):
 * - Client -> Server `0x01` (Audio ulaw8): `[0x01][uint32BE seq][uint16BE sampleRate][raw ulaw 16..4096B]`
 *   -> Server -> Other peers: `[0x01][1B peerIdLen][peerId utf8][uint32BE seq][uint16BE sampleRate][raw ulaw]`
 * - Client -> Server `0x02` (Ping):  `[0x02][float64BE clientMs]`
 *   -> Server -> Sender only: `[0x03][float64BE clientMs][float64BE serverNowMs]`
 * - Client -> Server `0x04` (Meta):  `[0x04][utf8 json <= 256B]`
 *   -> Server -> Other peers: `[0x04][1B peerIdLen][peerId utf8][utf8 json]`
 * - Client -> Server `0x05` (Audio PCM16): `[0x05][uint32BE seq][uint16BE sampleRate][Int16LE PCM]`
 *   -> Server -> Other peers: `[0x05][1B peerIdLen][peerId utf8][uint32BE seq][uint16BE sampleRate][Int16LE PCM]`
 * - Client -> Server `0x06` (Direct WebRTC Signal): `[0x06][1B toPeerIdLen][toPeerId utf8][utf8 json]`
 *   -> Server -> Target peer only: `[0x06][1B fromPeerIdLen][fromPeerId utf8][utf8 json]`
 * - Client -> Server `0x07` (Audio 10ms 24kHz IMA-ADPCM): `[0x07][uint32BE seq][uint16BE sampleRate][ADPCM frame]`
 *   -> Server -> Other peers: `[0x07][1B peerIdLen][peerId utf8][uint32BE seq][uint16BE sampleRate][ADPCM frame]`
 */

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const VOICE_WS_PATH_RE = /^\/api\/games\/karaoke\/rooms\/([^/]+)\/(?:voice-ws|voice\/ws)$/;

const MAX_WS_ROOMS = 40;
const MAX_WS_PEERS_PER_ROOM = 12;
const MAX_WS_PAYLOAD_BYTES = 16_384;
const MAX_RX_BUFFER_BYTES = 32_768;
const MAX_SOCKET_BACKPRESSURE_BYTES = 65_536;
const WS_KEEPALIVE_INTERVAL_MS = 20_000;
const WS_DEAD_PEER_TIMEOUT_MS = 45_000;

const MIN_AUDIO_FRAME_BYTES = 23; // 1 (type) + 4 (seq) + 2 (sampleRate) + 16 (min audio)
const MAX_AUDIO_FRAME_BYTES = 4103; // 1 (type) + 4 (seq) + 2 (sampleRate) + 4096 (max ulaw/pcm16/adpcm)
const MIN_SAMPLE_RATE = 8000;
const MAX_SAMPLE_RATE = 48_000;
const MAX_META_JSON_BYTES = 256;
const MAX_SIGNAL_JSON_BYTES = 16_000;

const OP_CONT = 0x00;
const OP_TEXT = 0x01;
const OP_BINARY = 0x02;
const OP_CLOSE = 0x08;
const OP_PING = 0x09;
const OP_PONG = 0x0a;

export const KARAOKE_WS_MSG_AUDIO = 0x01;
export const KARAOKE_WS_MSG_PING = 0x02;
export const KARAOKE_WS_MSG_PONG = 0x03;
export const KARAOKE_WS_MSG_META = 0x04;
export const KARAOKE_WS_MSG_PCM16 = 0x05;
export const KARAOKE_WS_MSG_SIGNAL = 0x06;
export const KARAOKE_WS_MSG_ADPCM = 0x07;

interface WsPeer {
  readonly roomId: string;
  readonly peerId: string;
  readonly peerIdBuf: Buffer;
  readonly socket: Duplex;
  lastSeenAt: number;
  awaitingPong: boolean;
  closed: boolean;
  close(): void;
}

const attachedServers = new WeakSet<HttpServer>();

/**
 * Encodes a single unmasked server-to-client RFC 6455 frame (FIN = 1).
 */
export function encodeWsFrame(opcode: number, payload: Buffer = Buffer.alloc(0)): Buffer {
  const len = payload.length;
  let headerLen: number;
  if (len < 126) {
    headerLen = 2;
  } else if (len <= 0xffff) {
    headerLen = 4;
  } else {
    headerLen = 10;
  }

  const out = Buffer.allocUnsafe(headerLen + len);
  out[0] = 0x80 | (opcode & 0x0f);
  if (len < 126) {
    out[1] = len;
  } else if (len <= 0xffff) {
    out[1] = 126;
    out.writeUInt16BE(len, 2);
  } else {
    out[1] = 127;
    out.writeBigUInt64BE(BigInt(len), 2);
  }
  if (len > 0) {
    payload.copy(out, headerLen);
  }
  return out;
}

const WS_PING_FRAME = encodeWsFrame(OP_PING);

function rejectUpgrade(socket: Duplex, statusLine: string): void {
  try {
    if (!socket.destroyed && socket.writable) {
      socket.write(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\n\r\n`);
    }
  } catch {
    // ignore broken socket
  } finally {
    socket.destroy();
  }
}

function configureSocketLowLatency(socket: Duplex): void {
  if (socket instanceof net.Socket) {
    socket.setNoDelay(true);
    socket.setKeepAlive(true, 15_000);
    return;
  }
  const maybeNet = socket as Duplex & {
    setNoDelay?: (noDelay?: boolean) => void;
    setKeepAlive?: (enable?: boolean, initialDelay?: number) => void;
  };
  if (typeof maybeNet.setNoDelay === 'function') {
    maybeNet.setNoDelay(true);
  }
  if (typeof maybeNet.setKeepAlive === 'function') {
    maybeNet.setKeepAlive(true, 15_000);
  }
}

function writeFrameSafe(peer: WsPeer, frame: Buffer, enforceBackpressure: boolean): void {
  if (peer.closed || peer.socket.destroyed || !peer.socket.writable) {
    return;
  }
  if (enforceBackpressure && peer.socket.writableLength > MAX_SOCKET_BACKPRESSURE_BYTES) {
    return;
  }
  try {
    peer.socket.write(frame);
  } catch {
    peer.close();
  }
}

function closePeerWithCode(peer: WsPeer, code: number): void {
  if (!peer.closed && !peer.socket.destroyed && peer.socket.writable) {
    const closePayload = Buffer.allocUnsafe(2);
    closePayload.writeUInt16BE(code, 0);
    try {
      peer.socket.write(encodeWsFrame(OP_CLOSE, closePayload));
    } catch {
      // ignore write error on dying socket
    }
  }
  peer.close();
}

export function attachKaraokeVoiceWs(server: FastifyInstance): () => void {
  const httpServer = server.server;
  if (attachedServers.has(httpServer)) {
    return () => {};
  }
  attachedServers.add(httpServer);

  const rooms = new Map<string, Map<string, WsPeer>>();

  const removePeerFromRoom = (peer: WsPeer): void => {
    const room = rooms.get(peer.roomId);
    if (!room) return;
    if (room.get(peer.peerId) === peer) {
      room.delete(peer.peerId);
      if (room.size === 0) {
        rooms.delete(peer.roomId);
      }
    }
  };

  const broadcastToOthers = (roomId: string, senderPeerId: string, frame: Buffer): void => {
    const room = rooms.get(roomId);
    if (!room || room.size < 2) return;
    for (const peer of room.values()) {
      if (peer.peerId === senderPeerId) continue;
      writeFrameSafe(peer, frame, true);
    }
  };

  const handleBinaryPayload = (peer: WsPeer, payload: Buffer): void => {
    if (payload.length === 0) return;
    const msgType = payload[0];

    if (
      msgType === KARAOKE_WS_MSG_AUDIO ||
      msgType === KARAOKE_WS_MSG_PCM16 ||
      msgType === KARAOKE_WS_MSG_ADPCM
    ) {
      if (payload.length < MIN_AUDIO_FRAME_BYTES || payload.length > MAX_AUDIO_FRAME_BYTES) {
        return;
      }
      const sampleRate = payload.readUInt16BE(5);
      if (sampleRate < MIN_SAMPLE_RATE || sampleRate > MAX_SAMPLE_RATE) {
        return;
      }
      const idLen = peer.peerIdBuf.length;
      const bodyLen = payload.length - 1;
      const outPayload = Buffer.allocUnsafe(2 + idLen + bodyLen);
      outPayload[0] = msgType;
      outPayload[1] = idLen;
      peer.peerIdBuf.copy(outPayload, 2);
      payload.copy(outPayload, 2 + idLen, 1);

      const outFrame = encodeWsFrame(OP_BINARY, outPayload);
      broadcastToOthers(peer.roomId, peer.peerId, outFrame);
      return;
    }

    if (msgType === KARAOKE_WS_MSG_SIGNAL) {
      if (payload.length < 5) return;
      const toLen = payload[1]!;
      if (toLen < 1 || payload.length <= 2 + toLen) return;
      const jsonLen = payload.length - 2 - toLen;
      if (jsonLen < 2 || jsonLen > MAX_SIGNAL_JSON_BYTES) return;
      const toPeerId = payload.subarray(2, 2 + toLen).toString('utf8');
      if (!toPeerId || toPeerId === peer.peerId) return;
      const room = rooms.get(peer.roomId);
      if (!room) return;
      const target = room.get(toPeerId);
      if (!target) return;

      const fromIdLen = peer.peerIdBuf.length;
      const outPayload = Buffer.allocUnsafe(2 + fromIdLen + jsonLen);
      outPayload[0] = KARAOKE_WS_MSG_SIGNAL;
      outPayload[1] = fromIdLen;
      peer.peerIdBuf.copy(outPayload, 2);
      payload.copy(outPayload, 2 + fromIdLen, 2 + toLen);
      writeFrameSafe(target, encodeWsFrame(OP_BINARY, outPayload), false);
      return;
    }

    if (msgType === KARAOKE_WS_MSG_PING) {
      if (payload.length < 9) return;
      const pongPayload = Buffer.allocUnsafe(17);
      pongPayload[0] = KARAOKE_WS_MSG_PONG;
      payload.copy(pongPayload, 1, 1, 9);
      pongPayload.writeDoubleBE(Date.now(), 9);
      writeFrameSafe(peer, encodeWsFrame(OP_BINARY, pongPayload), true);
      return;
    }

    if (msgType === KARAOKE_WS_MSG_META) {
      const metaLen = payload.length - 1;
      if (metaLen < 1 || metaLen > MAX_META_JSON_BYTES) {
        return;
      }
      const idLen = peer.peerIdBuf.length;
      const outPayload = Buffer.allocUnsafe(2 + idLen + metaLen);
      outPayload[0] = KARAOKE_WS_MSG_META;
      outPayload[1] = idLen;
      peer.peerIdBuf.copy(outPayload, 2);
      payload.copy(outPayload, 2 + idLen, 1);

      const outFrame = encodeWsFrame(OP_BINARY, outPayload);
      broadcastToOthers(peer.roomId, peer.peerId, outFrame);
    }
  };

  const onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer): void => {
    let pathname = '';
    let rawPeerId = '';
    try {
      const parsed = new URL(req.url ?? '/', 'http://localhost');
      pathname = parsed.pathname;
      rawPeerId = (parsed.searchParams.get('peerId') ?? '').trim();
    } catch {
      return;
    }

    const match = VOICE_WS_PATH_RE.exec(pathname);
    if (!match) {
      return;
    }

    let rawRoom = match[1] ?? '';
    try {
      rawRoom = decodeURIComponent(rawRoom);
    } catch {
      rejectUpgrade(socket, '400 Bad Request');
      return;
    }

    const roomId = sanitizeKaraokeVoiceRoomId(rawRoom);
    const rawKeyHeader = req.headers['sec-websocket-key'];
    const wsKey = typeof rawKeyHeader === 'string' ? rawKeyHeader.trim() : '';

    if (!roomId || !isValidKaraokePeerId(rawPeerId) || !wsKey) {
      rejectUpgrade(socket, '400 Bad Request');
      return;
    }

    const peerIdBuf = Buffer.from(rawPeerId, 'utf8');
    if (peerIdBuf.length === 0 || peerIdBuf.length > 255) {
      rejectUpgrade(socket, '400 Bad Request');
      return;
    }

    let room = rooms.get(roomId);
    if (!room) {
      for (const [id, existingRoom] of rooms) {
        if (existingRoom.size === 0) rooms.delete(id);
      }
      if (rooms.size >= MAX_WS_ROOMS) {
        rejectUpgrade(socket, '503 Service Unavailable');
        return;
      }
      room = new Map<string, WsPeer>();
      rooms.set(roomId, room);
    } else if (!room.has(rawPeerId) && room.size >= MAX_WS_PEERS_PER_ROOM) {
      rejectUpgrade(socket, '409 Conflict');
      return;
    }

    const previous = room.get(rawPeerId);
    if (previous) {
      previous.close();
    }

    const accept = createHash('sha1').update(`${wsKey}${WS_GUID}`).digest('base64');
    configureSocketLowLatency(socket);

    try {
      socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
          'Upgrade: websocket\r\n' +
          'Connection: Upgrade\r\n' +
          `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
      );
    } catch {
      if (room.size === 0) rooms.delete(roomId);
      socket.destroy();
      return;
    }

    const peer: WsPeer = {
      roomId,
      peerId: rawPeerId,
      peerIdBuf,
      socket,
      lastSeenAt: Date.now(),
      awaitingPong: false,
      closed: false,
      close(): void {
        if (peer.closed) return;
        peer.closed = true;
        removePeerFromRoom(peer);
        if (!socket.destroyed) {
          try {
            socket.end();
          } catch {
            // ignore
          }
          socket.destroy();
        }
      },
    };

    room.set(rawPeerId, peer);

    let rxBuf: Buffer = Buffer.alloc(0);
    let fragOpcode: number | null = null;
    let fragChunks: Buffer[] = [];
    let fragLen = 0;

    const handleCompleteMessage = (opcode: number, payload: Buffer): void => {
      if (opcode === OP_BINARY) {
        handleBinaryPayload(peer, payload);
      }
      // OP_TEXT (0x01) accepted cleanly as a no-op keepalive/control channel
    };

    const processRxBuffer = (): void => {
      while (!peer.closed && rxBuf.length >= 2) {
        const b0 = rxBuf[0]!;
        const b1 = rxBuf[1]!;
        const fin = (b0 & 0x80) !== 0;
        const rsv = b0 & 0x70;
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;

        if (rsv !== 0 || !masked) {
          closePeerWithCode(peer, 1002);
          return;
        }

        let payloadLen = b1 & 0x7f;
        let offset = 2;

        if (payloadLen === 126) {
          if (rxBuf.length < offset + 2) return;
          payloadLen = rxBuf.readUInt16BE(offset);
          offset += 2;
        } else if (payloadLen === 127) {
          if (rxBuf.length < offset + 8) return;
          const high = rxBuf.readUInt32BE(offset);
          const low = rxBuf.readUInt32BE(offset + 4);
          if (high !== 0 || low > MAX_WS_PAYLOAD_BYTES) {
            closePeerWithCode(peer, 1009);
            return;
          }
          payloadLen = low;
          offset += 8;
        }

        if (payloadLen > MAX_WS_PAYLOAD_BYTES) {
          closePeerWithCode(peer, 1009);
          return;
        }

        const isControl = opcode >= 0x08;
        if (isControl) {
          if ((opcode !== OP_CLOSE && opcode !== OP_PING && opcode !== OP_PONG) || !fin || payloadLen > 125) {
            closePeerWithCode(peer, 1002);
            return;
          }
        } else if (opcode !== OP_CONT && opcode !== OP_TEXT && opcode !== OP_BINARY) {
          closePeerWithCode(peer, 1002);
          return;
        }

        const totalFrameLen = offset + 4 + payloadLen;
        if (rxBuf.length < totalFrameLen) {
          return;
        }

        const m0 = rxBuf[offset]!;
        const m1 = rxBuf[offset + 1]!;
        const m2 = rxBuf[offset + 2]!;
        const m3 = rxBuf[offset + 3]!;
        const payloadStart = offset + 4;
        const payload = Buffer.allocUnsafe(payloadLen);
        for (let i = 0; i < payloadLen; i++) {
          const maskByte = (i & 3) === 0 ? m0 : (i & 3) === 1 ? m1 : (i & 3) === 2 ? m2 : m3;
          payload[i] = (rxBuf[payloadStart + i]! ^ maskByte) & 0xff;
        }

        rxBuf = totalFrameLen === rxBuf.length ? Buffer.alloc(0) : Buffer.from(rxBuf.subarray(totalFrameLen));

        peer.lastSeenAt = Date.now();
        peer.awaitingPong = false;

        if (opcode === OP_CLOSE) {
          writeFrameSafe(peer, encodeWsFrame(OP_CLOSE, payload.length >= 2 ? payload.subarray(0, 2) : Buffer.alloc(0)), false);
          peer.close();
          return;
        }

        if (opcode === OP_PING) {
          writeFrameSafe(peer, encodeWsFrame(OP_PONG, payload), false);
          continue;
        }

        if (opcode === OP_PONG) {
          continue;
        }

        if (opcode === OP_TEXT || opcode === OP_BINARY) {
          if (fragOpcode !== null) {
            closePeerWithCode(peer, 1002);
            return;
          }
          if (fin) {
            handleCompleteMessage(opcode, payload);
          } else {
            fragOpcode = opcode;
            fragChunks = [payload];
            fragLen = payload.length;
          }
          continue;
        }

        // OP_CONT (0x00)
        if (fragOpcode === null) {
          closePeerWithCode(peer, 1002);
          return;
        }
        fragLen += payload.length;
        if (fragLen > MAX_WS_PAYLOAD_BYTES) {
          closePeerWithCode(peer, 1009);
          return;
        }
        fragChunks.push(payload);
        if (fin) {
          const fullPayload = Buffer.concat(fragChunks, fragLen);
          const completedOp = fragOpcode;
          fragOpcode = null;
          fragChunks = [];
          fragLen = 0;
          handleCompleteMessage(completedOp, fullPayload);
        }
      }
    };

    const onData = (chunk: Buffer | string): void => {
      if (peer.closed) return;
      const incoming = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (incoming.length === 0) return;

      if (rxBuf.length + incoming.length > MAX_RX_BUFFER_BYTES) {
        closePeerWithCode(peer, 1009);
        return;
      }

      rxBuf = rxBuf.length === 0 ? incoming : Buffer.concat([rxBuf, incoming]);
      processRxBuffer();
    };

    socket.on('data', onData);
    socket.on('close', () => peer.close());
    socket.on('end', () => peer.close());
    socket.on('error', () => peer.close());

    if (head.length > 0) {
      onData(head);
    }
  };

  httpServer.on('upgrade', onUpgrade);

  const keepaliveTimer = setInterval(() => {
    const now = Date.now();
    for (const [roomId, room] of rooms) {
      for (const peer of [...room.values()]) {
        if (peer.closed || peer.socket.destroyed || !peer.socket.writable) {
          peer.close();
          continue;
        }
        if (peer.awaitingPong && now - peer.lastSeenAt >= WS_DEAD_PEER_TIMEOUT_MS) {
          peer.close();
          continue;
        }
        peer.awaitingPong = true;
        writeFrameSafe(peer, WS_PING_FRAME, false);
      }
      if (room.size === 0) {
        rooms.delete(roomId);
      }
    }
  }, WS_KEEPALIVE_INTERVAL_MS);
  keepaliveTimer.unref?.();

  let closedAll = false;
  return () => {
    if (closedAll) return;
    closedAll = true;
    clearInterval(keepaliveTimer);
    httpServer.off('upgrade', onUpgrade);
    attachedServers.delete(httpServer);
    for (const room of [...rooms.values()]) {
      for (const peer of [...room.values()]) {
        peer.close();
      }
    }
    rooms.clear();
  };
}
