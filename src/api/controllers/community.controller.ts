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
import { InstanceDto } from '@api/dto/instance.dto';
import { WAMonitoringService } from '@api/services/monitor.service';

export class CommunityController {
  constructor(private readonly waMonitor: WAMonitoringService) {}

  public async create({ instanceName }: InstanceDto, data: CommunityCreateDto) {
    return await this.waMonitor.waInstances[instanceName].communityCreate(data);
  }

  public async metadata({ instanceName }: InstanceDto, data: CommunityJidDto) {
    return await this.waMonitor.waInstances[instanceName].communityMetadata(data);
  }

  public async createGroup({ instanceName }: InstanceDto, data: CommunityCreateGroupDto) {
    return await this.waMonitor.waInstances[instanceName].communityCreateGroup(data);
  }

  public async leave({ instanceName }: InstanceDto, data: CommunityJidDto) {
    return await this.waMonitor.waInstances[instanceName].communityLeave(data);
  }

  public async updateSubject({ instanceName }: InstanceDto, data: CommunityUpdateSubjectDto) {
    return await this.waMonitor.waInstances[instanceName].communityUpdateSubject(data);
  }

  public async linkGroup({ instanceName }: InstanceDto, data: CommunityLinkGroupDto) {
    return await this.waMonitor.waInstances[instanceName].communityLinkGroup(data);
  }

  public async unlinkGroup({ instanceName }: InstanceDto, data: CommunityLinkGroupDto) {
    return await this.waMonitor.waInstances[instanceName].communityUnlinkGroup(data);
  }

  public async fetchLinkedGroups({ instanceName }: InstanceDto, data: CommunityJidDto) {
    return await this.waMonitor.waInstances[instanceName].communityFetchLinkedGroups(data);
  }

  public async requestParticipantsList({ instanceName }: InstanceDto, data: CommunityJidDto) {
    return await this.waMonitor.waInstances[instanceName].communityRequestParticipantsList(data);
  }

  public async requestParticipantsUpdate({ instanceName }: InstanceDto, data: CommunityRequestParticipantsUpdateDto) {
    return await this.waMonitor.waInstances[instanceName].communityRequestParticipantsUpdate(data);
  }

  public async participantsUpdate({ instanceName }: InstanceDto, data: CommunityParticipantsUpdateDto) {
    return await this.waMonitor.waInstances[instanceName].communityParticipantsUpdate(data);
  }

  public async updateDescription({ instanceName }: InstanceDto, data: CommunityUpdateDescriptionDto) {
    return await this.waMonitor.waInstances[instanceName].communityUpdateDescription(data);
  }

  public async inviteCode({ instanceName }: InstanceDto, data: CommunityJidDto) {
    return await this.waMonitor.waInstances[instanceName].communityInviteCode(data);
  }

  public async revokeInvite({ instanceName }: InstanceDto, data: CommunityJidDto) {
    return await this.waMonitor.waInstances[instanceName].communityRevokeInvite(data);
  }

  public async acceptInvite({ instanceName }: InstanceDto, data: CommunityInviteDto) {
    return await this.waMonitor.waInstances[instanceName].communityAcceptInvite(data);
  }

  public async revokeInviteV4({ instanceName }: InstanceDto, data: CommunityRevokeInviteV4Dto) {
    return await this.waMonitor.waInstances[instanceName].communityRevokeInviteV4(data);
  }

  public async acceptInviteV4({ instanceName }: InstanceDto, data: CommunityAcceptInviteV4Dto) {
    return await this.waMonitor.waInstances[instanceName].communityAcceptInviteV4(data);
  }

  public async inviteInfo({ instanceName }: InstanceDto, data: CommunityInviteDto) {
    return await this.waMonitor.waInstances[instanceName].communityGetInviteInfo(data);
  }

  public async toggleEphemeral({ instanceName }: InstanceDto, data: CommunityToggleEphemeralDto) {
    return await this.waMonitor.waInstances[instanceName].communityToggleEphemeral(data);
  }

  public async settingUpdate({ instanceName }: InstanceDto, data: CommunitySettingUpdateDto) {
    return await this.waMonitor.waInstances[instanceName].communitySettingUpdate(data);
  }

  public async memberAddMode({ instanceName }: InstanceDto, data: CommunityMemberAddModeDto) {
    return await this.waMonitor.waInstances[instanceName].communityMemberAddMode(data);
  }

  public async joinApprovalMode({ instanceName }: InstanceDto, data: CommunityJoinApprovalModeDto) {
    return await this.waMonitor.waInstances[instanceName].communityJoinApprovalMode(data);
  }

  public async fetchAllParticipating({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].communityFetchAllParticipating();
  }
}
