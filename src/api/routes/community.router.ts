import { RouterBroker } from '@api/abstract/abstract.router';
import {
  CommunityAcceptInviteV4Dto,
  CommunityCreateDto,
  CommunityCreateGroupDto,
  CommunityInviteDto,
  CommunityJidDto,
  CommunityJoinApprovalModeDto,
  CommunityLinkGroupDto,
  CommunityMemberAddModeDto,
  CommunityParticipantsUpdateDto,
  CommunityRequestParticipantsUpdateDto,
  CommunityRevokeInviteV4Dto,
  CommunitySettingUpdateDto,
  CommunityToggleEphemeralDto,
  CommunityUpdateDescriptionDto,
  CommunityUpdateSubjectDto,
} from '@api/dto/community.dto';
import { communityController } from '@api/server.module';
import {
  communityAcceptInviteV4Schema,
  communityCreateGroupSchema,
  communityCreateSchema,
  communityInviteSchema,
  communityJidSchema,
  communityJoinApprovalModeSchema,
  communityLinkGroupSchema,
  communityMemberAddModeSchema,
  communityParticipantsUpdateSchema,
  communityRequestParticipantsUpdateSchema,
  communityRevokeInviteV4Schema,
  communitySettingUpdateSchema,
  communityToggleEphemeralSchema,
  communityUpdateDescriptionSchema,
  communityUpdateSubjectSchema,
} from '@validate/validate.schema';
import { RequestHandler, Router } from 'express';

import { HttpStatus } from './index.router';

export class CommunityRouter extends RouterBroker {
  constructor(...guards: RequestHandler[]) {
    super();
    this.router
      .post(this.routerPath('create'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityCreateDto>({
          request: req,
          schema: communityCreateSchema,
          ClassRef: CommunityCreateDto,
          execute: (instance, data) => communityController.create(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('metadata'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJidDto>({
          request: req,
          schema: communityJidSchema,
          ClassRef: CommunityJidDto,
          execute: (instance, data) => communityController.metadata(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('createGroup'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityCreateGroupDto>({
          request: req,
          schema: communityCreateGroupSchema,
          ClassRef: CommunityCreateGroupDto,
          execute: (instance, data) => communityController.createGroup(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('leave'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJidDto>({
          request: req,
          schema: communityJidSchema,
          ClassRef: CommunityJidDto,
          execute: (instance, data) => communityController.leave(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateSubject'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityUpdateSubjectDto>({
          request: req,
          schema: communityUpdateSubjectSchema,
          ClassRef: CommunityUpdateSubjectDto,
          execute: (instance, data) => communityController.updateSubject(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('linkGroup'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityLinkGroupDto>({
          request: req,
          schema: communityLinkGroupSchema,
          ClassRef: CommunityLinkGroupDto,
          execute: (instance, data) => communityController.linkGroup(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('unlinkGroup'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityLinkGroupDto>({
          request: req,
          schema: communityLinkGroupSchema,
          ClassRef: CommunityLinkGroupDto,
          execute: (instance, data) => communityController.unlinkGroup(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('fetchLinkedGroups'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJidDto>({
          request: req,
          schema: communityJidSchema,
          ClassRef: CommunityJidDto,
          execute: (instance, data) => communityController.fetchLinkedGroups(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('requestParticipants'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJidDto>({
          request: req,
          schema: communityJidSchema,
          ClassRef: CommunityJidDto,
          execute: (instance, data) => communityController.requestParticipantsList(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateRequestParticipants'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityRequestParticipantsUpdateDto>({
          request: req,
          schema: communityRequestParticipantsUpdateSchema,
          ClassRef: CommunityRequestParticipantsUpdateDto,
          execute: (instance, data) => communityController.requestParticipantsUpdate(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateParticipants'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityParticipantsUpdateDto>({
          request: req,
          schema: communityParticipantsUpdateSchema,
          ClassRef: CommunityParticipantsUpdateDto,
          execute: (instance, data) => communityController.participantsUpdate(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateDescription'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityUpdateDescriptionDto>({
          request: req,
          schema: communityUpdateDescriptionSchema,
          ClassRef: CommunityUpdateDescriptionDto,
          execute: (instance, data) => communityController.updateDescription(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('inviteCode'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJidDto>({
          request: req,
          schema: communityJidSchema,
          ClassRef: CommunityJidDto,
          execute: (instance, data) => communityController.inviteCode(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('revokeInvite'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJidDto>({
          request: req,
          schema: communityJidSchema,
          ClassRef: CommunityJidDto,
          execute: (instance, data) => communityController.revokeInvite(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('acceptInvite'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityInviteDto>({
          request: req,
          schema: communityInviteSchema,
          ClassRef: CommunityInviteDto,
          execute: (instance, data) => communityController.acceptInvite(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('revokeInviteV4'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityRevokeInviteV4Dto>({
          request: req,
          schema: communityRevokeInviteV4Schema,
          ClassRef: CommunityRevokeInviteV4Dto,
          execute: (instance, data) => communityController.revokeInviteV4(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('acceptInviteV4'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityAcceptInviteV4Dto>({
          request: req,
          schema: communityAcceptInviteV4Schema,
          ClassRef: CommunityAcceptInviteV4Dto,
          execute: (instance, data) => communityController.acceptInviteV4(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('inviteInfo'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityInviteDto>({
          request: req,
          schema: communityInviteSchema,
          ClassRef: CommunityInviteDto,
          execute: (instance, data) => communityController.inviteInfo(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('toggleEphemeral'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityToggleEphemeralDto>({
          request: req,
          schema: communityToggleEphemeralSchema,
          ClassRef: CommunityToggleEphemeralDto,
          execute: (instance, data) => communityController.toggleEphemeral(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateSetting'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunitySettingUpdateDto>({
          request: req,
          schema: communitySettingUpdateSchema,
          ClassRef: CommunitySettingUpdateDto,
          execute: (instance, data) => communityController.settingUpdate(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateMemberAddMode'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityMemberAddModeDto>({
          request: req,
          schema: communityMemberAddModeSchema,
          ClassRef: CommunityMemberAddModeDto,
          execute: (instance, data) => communityController.memberAddMode(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateJoinApprovalMode'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CommunityJoinApprovalModeDto>({
          request: req,
          schema: communityJoinApprovalModeSchema,
          ClassRef: CommunityJoinApprovalModeDto,
          execute: (instance, data) => communityController.joinApprovalMode(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .get(this.routerPath('fetchAllParticipating'), ...guards, async (req, res) => {
        const response = await this.dataValidate({
          request: req,
          schema: null,
          ClassRef: CommunityJidDto,
          execute: (instance) => communityController.fetchAllParticipating(instance),
        });
        return res.status(HttpStatus.OK).json(response);
      });
  }

  public readonly router: Router = Router();
}
