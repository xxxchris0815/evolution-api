export class NumberDto {
  number: string;
}

export class getCatalogDto {
  number?: string;
  limit?: number;
  cursor?: string;
}

export class getCollectionsDto {
  number?: string;
  limit?: number;
}

export class QuickReplyDto {
  timestamp?: string;
  shortcut?: string;
  message?: string;
  keywords?: string[];
  count?: number;
}

export class RemoveQuickReplyDto {
  timestamp: string;
}

export class AssignChatDto {
  jid: string;
  agent: string | { id: string; name?: string; deviceId?: number };
}

export class UnassignChatDto {
  jid: string;
}

export class ChatAssignmentDto {
  jid: string;
}

export class AssignedChatsDto {
  agent: string | { id: string; name?: string; deviceId?: number };
}

export class ProductCreateDto {
  name: string;
  description: string;
  price: number;
  currency: string;
  retailerId?: string;
  url?: string;
  isHidden?: boolean;
  originCountryCode?: string;
  images: string[];
}

export class ProductUpdateDto {
  productId: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  retailerId?: string;
  url?: string;
  isHidden?: boolean;
  images: string[];
}

export class ProductDeleteDto {
  productIds: string[];
}

export class OrderDetailsDto {
  orderId: string;
  tokenBase64: string;
}

export class UpdateBussinesProfileDto {
  address?: string;
  websites?: string[];
  email?: string;
  description?: string;
  hours?: {
    timezone: string;
    days: Array<
      | {
          day: 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
          mode: 'specific_hours';
          openTimeInMinutes: string;
          closeTimeInMinutes: string;
        }
      | { day: 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'; mode: 'open_24h' | 'appointment_only' }
    >;
  };
}

export class UpdateCoverPhotoDto {
  photo: string;
}

export class RemoveCoverPhotoDto {
  id: string;
}
