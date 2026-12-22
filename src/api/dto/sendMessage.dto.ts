import { proto, WAPresence } from 'baileys';

export class Quoted {
  key: proto.IMessageKey;
  message: proto.IMessage;
}

export class Options {
  delay?: number;
  presence?: WAPresence;
  quoted?: Quoted;
  linkPreview?: boolean;
  encoding?: boolean;
  mentionsEveryOne?: boolean;
  mentioned?: string[];
  webhookUrl?: string;
  /** Unix seconds, milliseconds, or a Date. Used by scheduled sends. */
  scheduledTimestamp?: Date | number;
}

export class MediaMessage {
  mediatype: MediaType;
  mimetype?: string;
  caption?: string;
  // for document
  fileName?: string;
  // url or base64
  media: string;
  gifPlayback?: boolean | string;
}

export class StatusMessage {
  type: string;
  content: string;
  statusJidList?: string[];
  statusMentions?: string[];
  allContacts?: boolean;
  caption?: string;
  backgroundColor?: string;
  font?: number;
}

export class Metadata {
  number: string;
  delay?: number;
  quoted?: Quoted;
  linkPreview?: boolean;
  mentionsEveryOne?: boolean;
  mentioned?: string[];
  encoding?: boolean;
  notConvertSticker?: boolean;
}

export class SendTextDto extends Metadata {
  text: string;
}
export class SendPresence extends Metadata {
  text: string;
}

export class SendStatusDto extends Metadata {
  type: string;
  content: string;
  statusJidList?: string[];
  statusMentions?: string[];
  allContacts?: boolean;
  caption?: string;
  backgroundColor?: string;
  font?: number;
}

export class SendPollDto extends Metadata {
  name: string;
  selectableCount: number;
  values: string[];
  messageSecret?: Uint8Array;
}

export class EventLocation {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

/**
 * Key of an existing WhatsApp Event. Sending it again with this key edits
 * that event. Set `isCanceled` to cancel it.
 */
export class EventMessageKey {
  id: string;
  remoteJid: string;
  fromMe: boolean;
  participant?: string;
}

/**
 * WhatsApp Event (Baileys `event` message) for 1:1 chats and groups.
 * `call` / `callLink` are `audio` or `video`; Baileys creates the join link.
 */
export class SendEventDto extends Metadata {
  name: string;
  description?: string;
  /** ISO-8601 string or unix seconds (milliseconds accepted when > 1e12). */
  startTime: string | number;
  endTime?: string | number;
  location?: EventLocation;
  call?: 'audio' | 'video';
  callLink?: 'audio' | 'video';
  extraGuestsAllowed?: boolean;
  isCanceled?: boolean;
  isCancelled?: boolean;
  isScheduleCall?: boolean;
  key?: EventMessageKey;
}

export type MediaType = 'image' | 'document' | 'video' | 'audio' | 'ptv';

export class SendMediaDto extends Metadata {
  mediatype: MediaType;
  mimetype?: string;
  caption?: string;
  // for document
  fileName?: string;
  // url or base64
  media: string;
  gifPlayback?: boolean | string;
}

export class SendPtvDto extends Metadata {
  video: string;
}

export class SendStickerDto extends Metadata {
  sticker: string;
}

export class SendAudioDto extends Metadata {
  audio: string;
  /** Send as a WhatsApp voice note (PTT / Cloud API `audio.voice`). */
  ptt?: boolean;
  /** MIME of `audio` when it is already encoded (`encoding: false`). */
  mimetype?: string;
}

export type TypeButton = 'reply' | 'copy' | 'url' | 'call' | 'pix';

export type KeyType = 'phone' | 'email' | 'cpf' | 'cnpj' | 'random';

export class Button {
  type: TypeButton;
  displayText?: string;
  id?: string;
  url?: string;
  copyCode?: string;
  phoneNumber?: string;
  currency?: string;
  name?: string;
  keyType?: KeyType;
  key?: string;
}

export class SendButtonsDto extends Metadata {
  thumbnailUrl?: string;
  title: string;
  description?: string;
  footer?: string;
  buttons: Button[];
}

export class SendLocationDto extends Metadata {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

class Row {
  title: string;
  description: string;
  rowId: string;
}
class Section {
  title: string;
  rows: Row[];
}
export class SendListDto extends Metadata {
  title: string;
  description?: string;
  footerText?: string;
  buttonText: string;
  sections: Section[];
}

export class CarouselCard {
  title?: string;
  body: string;
  footer?: string;
  imageUrl?: string;
  buttons: Button[];
}

export class SendCarouselDto extends Metadata {
  body: string;
  cards: CarouselCard[];
}

export class ContactMessage {
  fullName: string;
  wuid: string;
  phoneNumber: string;
  organization?: string;
  email?: string;
  url?: string;
}

export class SendTemplateDto extends Metadata {
  name: string;
  language: string;
  components: any;
  webhookUrl?: string;
}
export class SendContactDto extends Metadata {
  contact: ContactMessage[];
}

export class SendReactionDto {
  key: proto.IMessageKey;
  reaction: string;
}

export class SendPollVoteDto {
  key: proto.IMessageKey;
  options: string[];
  jidMode?: 'auto' | 'lid' | 'pn';
}

export class SendEventResponseDto {
  key: proto.IMessageKey;
  response: 'going' | 'maybe' | 'not_going';
  extraGuestCount?: number;
  jidMode?: 'auto' | 'lid' | 'pn';
}

export class SendProductDto extends Metadata {
  productId: string;
  businessOwnerJid: string;
  productImage: string;
  retailerId?: string;
  title?: string;
  description?: string;
  currencyCode?: string;
  priceAmount1000?: number;
  url?: string;
  productImageCount?: number;
  caption?: string;
}

export class SendScheduledDto extends Metadata {
  scheduledTimestamp: string | number;
  text?: string;
  mediatype?: 'image' | 'video';
  media?: string;
  mimetype?: string;
  caption?: string;
  fileName?: string;
  gifPlayback?: boolean | string;
}

export class CancelScheduledDto {
  number?: string;
  key: proto.IMessageKey;
}

export class PinMessageDto extends Metadata {
  key: proto.IMessageKey;
  type: 'PIN_FOR_ALL' | 'UNPIN_FOR_ALL' | 'pin' | 'unpin' | 1 | 2;
  time?: 86400 | 604800 | 2592000;
}

export class AlbumMediaItem {
  mediatype: 'image' | 'video';
  media: string;
  caption?: string;
  mimetype?: string;
}

export class SendAlbumDto extends Metadata {
  album: AlbumMediaItem[];
}

export class StickerPackStickerDto {
  data: string;
  emojis?: string[];
  accessibilityLabel?: string;
}

export class SendStickerPackDto extends Metadata {
  stickerPack: {
    name: string;
    publisher: string;
    cover: string;
    stickers: StickerPackStickerDto[];
    description?: string;
    packId?: string;
  };
}
