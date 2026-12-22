import { JSONSchema7 } from 'json-schema';
import { v4 } from 'uuid';

const isNotEmpty = (...propertyNames: string[]): JSONSchema7 => {
  const properties = {};
  propertyNames.forEach(
    (property) =>
      (properties[property] = {
        minLength: 1,
        description: `The "${property}" cannot be empty`,
      }),
  );
  return {
    if: {
      propertyNames: {
        enum: [...propertyNames],
      },
    },
    then: { properties },
  };
};

export const newsletterJidSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
  },
  required: ['jid'],
  ...isNotEmpty('jid'),
};

export const newsletterCreateSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
  },
  required: ['name'],
  ...isNotEmpty('name'),
};

export const newsletterUpdateSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
    picture: { type: 'string' },
  },
  required: ['jid'],
  ...isNotEmpty('jid'),
};

export const newsletterMetadataSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['invite', 'jid'] },
    key: { type: 'string' },
  },
  required: ['type', 'key'],
  ...isNotEmpty('type', 'key'),
};

export const newsletterUpdateNameSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    name: { type: 'string' },
  },
  required: ['jid', 'name'],
  ...isNotEmpty('jid', 'name'),
};

export const newsletterUpdateDescriptionSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    description: { type: 'string' },
  },
  required: ['jid', 'description'],
  ...isNotEmpty('jid', 'description'),
};

export const newsletterUpdatePictureSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    picture: { type: 'string' },
  },
  required: ['jid', 'picture'],
  ...isNotEmpty('jid', 'picture'),
};

export const newsletterReactMessageSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    serverId: { type: 'string' },
    reaction: { type: 'string' },
  },
  required: ['jid', 'serverId'],
  ...isNotEmpty('jid', 'serverId'),
};

export const newsletterFetchMessagesSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    count: { type: 'integer', minimum: 1 },
    since: { type: 'integer' },
    after: { type: 'integer' },
  },
  required: ['jid', 'count', 'since', 'after'],
  ...isNotEmpty('jid'),
};

export const newsletterChangeOwnerSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    newOwnerJid: { type: 'string' },
  },
  required: ['jid', 'newOwnerJid'],
  ...isNotEmpty('jid', 'newOwnerJid'),
};

export const newsletterDemoteSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    jid: { type: 'string' },
    userJid: { type: 'string' },
  },
  required: ['jid', 'userJid'],
  ...isNotEmpty('jid', 'userJid'),
};
