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

export const communityJidSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
  },
  required: ['communityJid'],
  ...isNotEmpty('communityJid'),
};

export const communityCreateSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    subject: { type: 'string' },
    body: { type: 'string' },
  },
  required: ['subject', 'body'],
  ...isNotEmpty('subject', 'body'),
};

export const communityCreateGroupSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    subject: { type: 'string' },
    parentCommunityJid: { type: 'string' },
    participants: {
      type: 'array',
      minItems: 1,
      items: { type: 'string' },
    },
  },
  required: ['subject', 'participants', 'parentCommunityJid'],
  ...isNotEmpty('subject', 'parentCommunityJid'),
};

export const communityUpdateSubjectSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    subject: { type: 'string' },
  },
  required: ['communityJid', 'subject'],
  ...isNotEmpty('communityJid', 'subject'),
};

export const communityLinkGroupSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    groupJid: { type: 'string' },
    parentCommunityJid: { type: 'string' },
  },
  required: ['groupJid', 'parentCommunityJid'],
  ...isNotEmpty('groupJid', 'parentCommunityJid'),
};

export const communityRequestParticipantsUpdateSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    action: { type: 'string', enum: ['approve', 'reject'] },
    participants: {
      type: 'array',
      minItems: 1,
      items: { type: 'string' },
    },
  },
  required: ['communityJid', 'participants', 'action'],
  ...isNotEmpty('communityJid', 'action'),
};

export const communityParticipantsUpdateSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    action: { type: 'string', enum: ['add', 'remove', 'promote', 'demote', 'modify'] },
    participants: {
      type: 'array',
      minItems: 1,
      items: { type: 'string' },
    },
  },
  required: ['communityJid', 'participants', 'action'],
  ...isNotEmpty('communityJid', 'action'),
};

export const communityUpdateDescriptionSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    description: { type: 'string' },
  },
  required: ['communityJid'],
  ...isNotEmpty('communityJid'),
};

export const communityInviteSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    inviteCode: { type: 'string' },
  },
  required: ['inviteCode'],
  ...isNotEmpty('inviteCode'),
};

export const communityRevokeInviteV4Schema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    invitedJid: { type: 'string' },
  },
  required: ['communityJid', 'invitedJid'],
  ...isNotEmpty('communityJid', 'invitedJid'),
};

export const communityAcceptInviteV4Schema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    key: {},
    inviteMessage: { type: 'object' },
  },
  required: ['key', 'inviteMessage'],
};

export const communityToggleEphemeralSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    expiration: { type: 'number' },
  },
  required: ['communityJid', 'expiration'],
  ...isNotEmpty('communityJid'),
};

export const communitySettingUpdateSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    action: { type: 'string', enum: ['announcement', 'not_announcement', 'locked', 'unlocked'] },
  },
  required: ['communityJid', 'action'],
  ...isNotEmpty('communityJid', 'action'),
};

export const communityMemberAddModeSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    mode: { type: 'string', enum: ['admin_add', 'all_member_add'] },
  },
  required: ['communityJid', 'mode'],
  ...isNotEmpty('communityJid', 'mode'),
};

export const communityJoinApprovalModeSchema: JSONSchema7 = {
  $id: v4(),
  type: 'object',
  properties: {
    communityJid: { type: 'string' },
    mode: { type: 'string', enum: ['on', 'off'] },
  },
  required: ['communityJid', 'mode'],
  ...isNotEmpty('communityJid', 'mode'),
};
