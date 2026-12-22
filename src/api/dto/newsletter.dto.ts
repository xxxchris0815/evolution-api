export class NewsletterJidDto {
  jid: string;
}

export class NewsletterCreateDto {
  name: string;
  description?: string;
}

export class NewsletterUpdateDto extends NewsletterJidDto {
  name?: string;
  description?: string;
  picture?: string;
}

export class NewsletterMetadataDto {
  type: 'invite' | 'jid';
  key: string;
}

export class NewsletterUpdateNameDto extends NewsletterJidDto {
  name: string;
}

export class NewsletterUpdateDescriptionDto extends NewsletterJidDto {
  description: string;
}

export class NewsletterUpdatePictureDto extends NewsletterJidDto {
  picture: string;
}

export class NewsletterReactMessageDto extends NewsletterJidDto {
  serverId: string;
  reaction?: string;
}

export class NewsletterFetchMessagesDto extends NewsletterJidDto {
  count: number;
  since: number;
  after: number;
}

export class NewsletterChangeOwnerDto extends NewsletterJidDto {
  newOwnerJid: string;
}

export class NewsletterDemoteDto extends NewsletterJidDto {
  userJid: string;
}
