export class Metadata {
  number: string;
}

export class OfferCallDto extends Metadata {
  isVideo?: boolean;
  callDuration?: number;
}

export class CreateCallLinkDto {
  type: 'audio' | 'video';
  event?: { startTime: number };
  timeoutMs?: number;
}
