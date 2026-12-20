#!/usr/bin/env python3
"""UCO website - live page push. Author: mln&Clody

A WebSocket server (Python standard library only) behind nginx `location = /ws`:
- a page connects with `?t=<token>`; the token is made by the site (app/lib/Push.php):
  "<account>.<expires>.<first 32 hex of HMAC-SHA256(secret, '<account>.<expires>')>", secret = --secret file;
- after a change the site sends ONE UDP datagram "<topic> <acc>,<acc>,..." to 127.0.0.1:--udp-port;
- every open socket of those accounts gets the text "<topic>"; the page then fetches its own state from the site.
Nothing else goes through it: no data, no commands from pages (frames from a page are only read for close / ping).
Both ports listen on 127.0.0.1 only. Pings every 25 s (browsers answer them); a socket silent for 75 s is closed.

  python3 -I push_server.py --secret /var/www/ucoweb/var/push_secret [--ws-port 8095] [--udp-port 8096]
"""
import argparse
import asyncio
import base64
import hashlib
import hmac
import struct
import time
import urllib.parse

GUID = b'258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
MAX_PER_ACC = 8          # open pages of one player
MAX_TOTAL = 3000         # all sockets
PING_SECS = 25
IDLE_SECS = 75
MAX_FRAME = 1024         # a page never needs to send more
MAX_BUFFER = 64 * 1024   # a socket that does not read is dropped

conns = {}               # account -> set of Conn
SECRET = b''
stats = {'opened': 0, 'refused': 0, 'pushed': 0}


def log(*a):
    print(time.strftime('%Y-%m-%d %H:%M:%S'), *a, flush=True)


def frame(op, payload=b''):
    n = len(payload)
    if n < 126:
        head = bytes([0x80 | op, n])
    elif n < 65536:
        head = bytes([0x80 | op, 126]) + struct.pack('>H', n)
    else:
        head = bytes([0x80 | op, 127]) + struct.pack('>Q', n)
    return head + payload


def check_token(tok):
    try:
        acc_s, exp_s, sig = tok.split('.')
        acc, exp = int(acc_s), int(exp_s)
    except ValueError:
        return None
    if acc <= 0 or exp < time.time() or len(sig) != 32:
        return None
    want = hmac.new(SECRET, ('%d.%d' % (acc, exp)).encode(), hashlib.sha256).hexdigest()[:32]
    return acc if hmac.compare_digest(want, sig) else None


class Conn:
    def __init__(self, acc, writer):
        self.acc = acc
        self.writer = writer
        self.closed = False

    def send(self, data):
        if self.closed:
            return
        try:
            if self.writer.transport.get_write_buffer_size() > MAX_BUFFER:
                self.close()
                return
            self.writer.write(data)
        except Exception:
            self.close()

    def close(self):
        if self.closed:
            return
        self.closed = True
        try:
            self.writer.close()
        except Exception:
            pass


def total():
    return sum(len(s) for s in conns.values())


async def refuse(writer, code, text):
    stats['refused'] += 1
    try:
        writer.write(('HTTP/1.1 %d %s\r\nContent-Length: 0\r\nConnection: close\r\n\r\n' % (code, text)).encode())
        await writer.drain()
    except Exception:
        pass
    writer.close()


async def handle(reader, writer):
    try:
        head = await asyncio.wait_for(reader.readuntil(b'\r\n\r\n'), 10)
    except Exception:
        writer.close()
        return
    lines = head.decode('latin-1').split('\r\n')
    parts = lines[0].split(' ')
    hdr = {}
    for line in lines[1:]:
        if ':' in line:
            k, v = line.split(':', 1)
            hdr[k.strip().lower()] = v.strip()
    if len(parts) < 2 or parts[0] != 'GET' or 'websocket' not in hdr.get('upgrade', '').lower() \
            or not hdr.get('sec-websocket-key'):
        await refuse(writer, 400, 'Bad Request')
        return
    tok = urllib.parse.parse_qs(urllib.parse.urlsplit(parts[1]).query).get('t', [''])[0]
    acc = check_token(tok)
    if acc is None:
        await refuse(writer, 403, 'Forbidden')
        return
    if total() >= MAX_TOTAL or len(conns.get(acc, ())) >= MAX_PER_ACC:
        await refuse(writer, 503, 'Busy')
        return
    accept = base64.b64encode(hashlib.sha1(hdr['sec-websocket-key'].encode() + GUID).digest()).decode()
    writer.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                  'Sec-WebSocket-Accept: %s\r\n\r\n' % accept).encode())
    c = Conn(acc, writer)
    conns.setdefault(acc, set()).add(c)
    stats['opened'] += 1
    try:
        while not c.closed:
            b1, b2 = await asyncio.wait_for(reader.readexactly(2), IDLE_SECS)
            op, n = b1 & 0x0F, b2 & 0x7F
            if n == 126:
                n = struct.unpack('>H', await reader.readexactly(2))[0]
            elif n == 127:
                n = struct.unpack('>Q', await reader.readexactly(8))[0]
            if not b2 & 0x80 or n > MAX_FRAME:      # a page's frames are always masked and small
                break
            mask = await reader.readexactly(4)
            data = bytes(x ^ mask[i % 4] for i, x in enumerate(await reader.readexactly(n)))
            if op == 8:                              # close
                c.send(frame(8, data[:2]))
                break
            if op == 9:                              # ping -> pong
                c.send(frame(10, data))
            # text / binary / pong: nothing to do (pages send nothing)
    except Exception:
        pass
    finally:
        c.close()
        s = conns.get(acc)
        if s is not None:
            s.discard(c)
            if not s:
                del conns[acc]


class Udp(asyncio.DatagramProtocol):
    def datagram_received(self, data, addr):
        if addr[0] != '127.0.0.1' or len(data) > 4096:
            return
        try:
            topic, ids = data.decode('ascii').split(' ', 1)
        except (UnicodeDecodeError, ValueError):
            return
        if not topic.isalnum() or len(topic) > 16:
            return
        msg = frame(1, topic.encode())
        for s in ids.split(','):
            if s.isdigit():
                for c in list(conns.get(int(s), ())):
                    c.send(msg)
                    stats['pushed'] += 1


async def pinger():
    ping = frame(9)
    last = time.time()
    while True:
        await asyncio.sleep(PING_SECS)
        for s in list(conns.values()):
            for c in list(s):
                c.send(ping)
        if time.time() - last >= 3600:
            last = time.time()
            log('sockets %d players %d opened %d refused %d pushed %d' % (total(), len(conns), stats['opened'],
                                                                           stats['refused'], stats['pushed']))


async def main():
    global SECRET
    ap = argparse.ArgumentParser()
    ap.add_argument('--secret', required=True)
    ap.add_argument('--ws-port', type=int, default=8095)
    ap.add_argument('--udp-port', type=int, default=8096)
    a = ap.parse_args()
    with open(a.secret, 'rb') as f:
        SECRET = f.read().strip()
    if len(SECRET) < 32:
        raise SystemExit('secret too short')
    server = await asyncio.start_server(handle, '127.0.0.1', a.ws_port, limit=16384)
    await asyncio.get_running_loop().create_datagram_endpoint(Udp, local_addr=('127.0.0.1', a.udp_port))
    log('push server: ws 127.0.0.1:%d udp 127.0.0.1:%d' % (a.ws_port, a.udp_port))
    asyncio.create_task(pinger())
    async with server:
        await server.serve_forever()


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
