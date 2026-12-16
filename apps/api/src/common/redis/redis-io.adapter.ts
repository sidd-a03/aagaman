import { Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import type { Server, ServerOptions } from 'socket.io';

const CONNECT_TIMEOUT_MS = 10_000;

export class RedisIoAdapter extends IoAdapter {
  private readonly log = new Logger(RedisIoAdapter.name);
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private readonly clients: { isOpen: boolean; close(): Promise<void> }[] = [];

  async connectToRedis(url: string): Promise<void> {
    const pub = createClient({
      url,
      RESP: 2,
      pingInterval: 30_000,
      socket: { reconnectStrategy: (retries) => Math.min(250 * 2 ** retries, 10_000) },
    });
    // Pub/sub needs a connection of its own.
    const sub = pub.duplicate();
    this.clients.push(pub, sub);

    for (const [name, client] of [['publisher', pub], ['subscriber', sub]] as const) {
      // Without a listener, a dropped connection would crash the process. It reconnects by itself.
      client.on('error', (err: unknown) => this.log.warn(`Redis ${name}: ${describe(err)}`));
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Couldn't reach Redis within ${CONNECT_TIMEOUT_MS / 1000}s`)), CONNECT_TIMEOUT_MS);
    });
    
    try {
      await Promise.race([Promise.all([pub.connect(), sub.connect()]), timeout]);
    } catch (err) {
      await this.dispose();
      throw err;
    } finally {
      clearTimeout(timer);
    }

    this.adapterConstructor = createAdapter(pub, sub, { key: 'aagaman:socket.io' });
    this.log.log(`Realtime fan-out through Redis (${new URL(url).host})`);
  }

  override createIOServer(port: number | undefined, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options);
    if (this.adapterConstructor) server.adapter(this.adapterConstructor);
    return server;
  }

  /** Called by Nest on shutdown (enableShutdownHooks): closes the Redis connections. */
  override async dispose(): Promise<void> {
    await super.dispose();
    await Promise.allSettled(this.clients.filter((c) => c.isOpen).map((c) => c.close()));
  }
}

/** Connection errors are often an AggregateError with an empty message; show the code then. */
function describe(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const code = (err as NodeJS.ErrnoException).code;
  return err.message || code || err.name;
}
