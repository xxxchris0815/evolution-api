import { JSONSchema7 } from 'json-schema';

export const catalogSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    number: { type: 'string' },
    limit: { type: 'number' },
  },
};

export const collectionsSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    number: { type: 'string' },
    limit: { type: 'number' },
  },
};

export const quickReplySchema: JSONSchema7 = {
  type: 'object',
  properties: {
    timestamp: { type: 'string' },
    shortcut: { type: 'string' },
    message: { type: 'string' },
    keywords: { type: 'array', items: { type: 'string' } },
    count: { type: 'number' },
  },
};

export const removeQuickReplySchema: JSONSchema7 = {
  type: 'object',
  properties: {
    timestamp: { type: 'string' },
  },
  required: ['timestamp'],
};

export const assignChatSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    jid: { type: 'string' },
    agent: {},
  },
  required: ['jid', 'agent'],
};

export const unassignChatSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    jid: { type: 'string' },
  },
  required: ['jid'],
};

export const chatAssignmentSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    jid: { type: 'string' },
  },
  required: ['jid'],
};

export const assignedChatsSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    agent: {},
  },
  required: ['agent'],
};

export const productCreateSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    price: { type: 'number' },
    currency: { type: 'string' },
    retailerId: { type: 'string' },
    url: { type: 'string' },
    isHidden: { type: 'boolean' },
    originCountryCode: { type: ['string', 'null'] },
    images: { type: 'array', minItems: 1, items: { type: 'string' } },
  },
  required: ['name', 'description', 'price', 'currency', 'images'],
};

export const productUpdateSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    productId: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
    price: { type: 'number' },
    currency: { type: 'string' },
    retailerId: { type: 'string' },
    url: { type: 'string' },
    isHidden: { type: 'boolean' },
    images: { type: 'array', minItems: 1, items: { type: 'string' } },
  },
  required: ['productId', 'name', 'description', 'price', 'currency', 'images'],
};

export const productDeleteSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    productIds: { type: 'array', minItems: 1, items: { type: 'string' } },
  },
  required: ['productIds'],
};

export const orderDetailsSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    orderId: { type: 'string' },
    tokenBase64: { type: 'string' },
  },
  required: ['orderId', 'tokenBase64'],
};

export const updateBussinesProfileSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    address: { type: 'string' },
    websites: { type: 'array', items: { type: 'string' } },
    email: { type: 'string' },
    description: { type: 'string' },
    hours: { type: 'object' },
  },
};

export const updateCoverPhotoSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    photo: { type: 'string' },
  },
  required: ['photo'],
};

export const removeCoverPhotoSchema: JSONSchema7 = {
  type: 'object',
  properties: {
    id: { type: 'string' },
  },
  required: ['id'],
};
