import { proto } from 'baileys';

export class CommunityJidDto {
  communityJid: string;
}

export class CommunityCreateDto {
  subject: string;
  body: string;
}

export class CommunityCreateGroupDto {
  subject: string;
  participants: string[];
  parentCommunityJid: string;
}

export class CommunityUpdateSubjectDto extends CommunityJidDto {
  subject: string;
}

export class CommunityLinkGroupDto {
  groupJid: string;
  parentCommunityJid: string;
}

export class CommunityRequestParticipantsUpdateDto extends CommunityJidDto {
  participants: string[];
  action: 'approve' | 'reject';
}

export class CommunityParticipantsUpdateDto extends CommunityJidDto {
  participants: string[];
  action: 'add' | 'remove' | 'promote' | 'demote' | 'modify';
}

export class CommunityUpdateDescriptionDto extends CommunityJidDto {
  description?: string;
}

export class CommunityInviteDto {
  inviteCode: string;
}

export class CommunityRevokeInviteV4Dto {
  communityJid: string;
  invitedJid: string;
}

export class CommunityAcceptInviteV4Dto {
  key: string | proto.IMessageKey;
  inviteMessage: proto.Message.IGroupInviteMessage;
}

export class CommunityToggleEphemeralDto extends CommunityJidDto {
  expiration: number;
}

export class CommunitySettingUpdateDto extends CommunityJidDto {
  action: 'announcement' | 'not_announcement' | 'locked' | 'unlocked';
}

export class CommunityMemberAddModeDto extends CommunityJidDto {
  mode: 'admin_add' | 'all_member_add';
}

export class CommunityJoinApprovalModeDto extends CommunityJidDto {
  mode: 'on' | 'off';
}
