import { proto } from 'baileys';

/**
 * Disappearing messages arrive wrapped in an `ephemeralMessage` envelope.
 * The stored/forwarded payload is the inner message.
 */
export function unwrapEphemeral(message?: proto.IMessage | null): proto.IMessage | null | undefined {
  return message?.ephemeralMessage?.message ?? message;
}
