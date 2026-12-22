export type ChatwootMessageKey = {
  addressingMode?: string;
  remoteJid?: string;
  remoteJidAlt?: string;
};

export function isLidJid(jid?: string | null): boolean {
  return typeof jid === 'string' && jid.endsWith('@lid');
}

export function isPhoneJid(jid?: string | null): boolean {
  return typeof jid === 'string' && jid.includes('@') && !isLidJid(jid);
}

/**
 * Resolve the Chatwoot conversation identifier for a WhatsApp key.
 * When WhatsApp omits remoteJidAlt, keep the LID instead of treating undefined
 * or LID digits as a phone number.
 */
export function resolveChatwootPhoneJid(key: ChatwootMessageKey, isGroup: boolean): string {
  const remoteJid = key.remoteJid || '';
  const isLid = key.addressingMode === 'lid' || isLidJid(remoteJid);

  if (!isLid || isGroup) {
    return remoteJid;
  }

  if (isPhoneJid(key.remoteJidAlt)) {
    return key.remoteJidAlt as string;
  }

  return remoteJid;
}

export function isUnresolvedLid(phoneNumber?: string | null): boolean {
  return isLidJid(phoneNumber);
}

export function lidDigits(jid?: string | null): string {
  return (jid || '').split('@')[0].split(':')[0];
}

/** True when a stored Chatwoot phone is actually the LID digits, not a WhatsApp number. */
export function isLidDigitsUsedAsPhone(remoteJid: string, phoneNumber?: string | null): boolean {
  const digits = (phoneNumber || '').replace(/\D/g, '');
  return Boolean(digits) && digits === lidDigits(remoteJid);
}

export function isBotInitCommand(command: string): boolean {
  const normalized = command.trim().toLowerCase();
  return /^(init|iniciar)(:|$)/.test(normalized);
}

export type AdsReferralInput = {
  title?: string;
  body?: string;
  thumbnailUrl?: string;
  sourceUrl?: string;
  sourceId?: string;
  sourceType?: string;
  mediaType?: string;
  mediaUrl?: string;
};

export function extractExternalAdReply(msg: any) {
  return (
    msg?.extendedTextMessage?.contextInfo?.externalAdReply ||
    msg?.contextInfo?.externalAdReply ||
    msg?.message?.extendedTextMessage?.contextInfo?.externalAdReply ||
    msg?.message?.contextInfo?.externalAdReply
  );
}

export function getAdsMessage(msg: any): AdsReferralInput {
  const externalAdReply = extractExternalAdReply(msg);

  return {
    title: externalAdReply?.title,
    body: externalAdReply?.body,
    thumbnailUrl: externalAdReply?.thumbnailUrl,
    sourceUrl: externalAdReply?.sourceUrl,
    sourceId: externalAdReply?.sourceId,
    sourceType: externalAdReply?.sourceType,
    mediaType: externalAdReply?.mediaType,
    mediaUrl: externalAdReply?.mediaUrl,
  };
}

export function buildReferralAttributes(adsMessage: AdsReferralInput) {
  const referral: Record<string, string> = {};

  if (adsMessage.sourceId) referral.source_id = adsMessage.sourceId;
  if (adsMessage.sourceType) referral.source_type = adsMessage.sourceType;
  if (adsMessage.sourceUrl) referral.source_url = adsMessage.sourceUrl;
  if (adsMessage.title) referral.headline = adsMessage.title;
  if (adsMessage.body) referral.body = adsMessage.body;
  if (adsMessage.mediaType) referral.media_type = adsMessage.mediaType;
  if (adsMessage.mediaUrl) referral.media_url = adsMessage.mediaUrl;
  if (adsMessage.thumbnailUrl) referral.image_url = adsMessage.thumbnailUrl;

  return Object.keys(referral).length > 0 ? referral : undefined;
}

export function isAdsMessage(adsMessage?: AdsReferralInput | null): boolean {
  return Boolean(adsMessage && (adsMessage.title || adsMessage.body || adsMessage.thumbnailUrl || adsMessage.sourceId));
}
