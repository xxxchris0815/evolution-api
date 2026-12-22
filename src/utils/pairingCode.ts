/** Request a pairing code at most once per socket to avoid WhatsApp rate-overlimit. */
export function shouldRequestPairingCode(
  phoneNumber: string | undefined | null,
  pairingCodeSocket: unknown,
  client: unknown,
): boolean {
  return Boolean(phoneNumber) && pairingCodeSocket !== client;
}
